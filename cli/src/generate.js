import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { applyMarkers, hasMarkers } from './markers.js';
import { flagsFor, DATABASES, FEATURES, FRONTENDS, RENDERINGS, TEMPLATES, TESTING, THEMES } from './options.js';
import { FRONTEND_SKILLS, REACT_SOURCE, SVELTE_SKILLS, isRemoved, removals } from './plan.js';
import { CLIENT_RENDERING, ciFor, compose, configureEnv, dockerfileFor, dropPackages, dropSkills, installGuideFor, pruneLockfile, setPackageName, setTheme } from './files.js';
import { rewriteCommands } from './pm.js';

const CLI_ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = [/^node_modules\//, /^\.git\//, /^public\/build\//, /^public\/hot$/, /^\.env$/, /^storage\/.*\.sqlite/, /(^|\/)\.DS_Store$/];

// templateDir is the copy shipped inside the npm package, or the repository
// this CLI lives in when it runs from a checkout.
export function templateDir(source) {
    if (source) return source;
    const packed = join(CLI_ROOT, 'template');
    if (existsSync(packed)) return packed;
    return join(CLI_ROOT, '..');
}

export function listFiles(root) {
    if (existsSync(join(root, '.git'))) {
        const out = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8' });
        return out
            .split('\0')
            .filter(Boolean)
            .filter((file) => existsSync(join(root, file)) && !SKIP.some((re) => re.test(file)))
            .sort();
    }
    const files = [];
    const walk = (dir) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const full = join(dir, entry.name);
            const rel = relative(root, full).split(sep).join('/');
            if (SKIP.some((re) => re.test(entry.isDirectory() ? `${rel}/` : rel))) continue;
            if (entry.isDirectory()) walk(full);
            else files.push(rel);
        }
    };
    walk(root);
    return files.sort();
}

// npm drops .gitignore files from packages, so the packed template stores them as _gitignore.
const outputName = (file) => file.replace(/(^|\/)_gitignore$/, '$1.gitignore').replace(/\.tmpl$/, '');

function copyFile(from, to, flags, label) {
    let data = readFileSync(from);
    const text = data.toString('utf8');
    if (hasMarkers(text) && !text.includes('�')) data = Buffer.from(applyMarkers(text, flags, label));
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, data);
    if (statSync(from).mode & 0o111) execFileSync('chmod', ['+x', to]);
}

function edit(target, file, change) {
    const path = join(target, file);
    if (!existsSync(path)) return;
    writeFileSync(path, change(readFileSync(path, 'utf8')));
}

export function generate({ source, target, opts, name }) {
    const root = templateDir(source);
    const flags = flagsFor(opts);
    const removed = removals(flags);

    if (existsSync(target) && readdirSync(target).length) throw new Error(`${target} is not empty.`);
    mkdirSync(target, { recursive: true });

    const written = new Set();
    for (const file of listFiles(root)) {
        const out = outputName(file);
        if (isRemoved(out, removed)) continue;
        copyFile(join(root, file), join(target, out), flags, file);
        written.add(out);
    }

    // The React frontend replaces the Svelte files that removals() dropped.
    if (flags.react) {
        const prefix = `${REACT_SOURCE}/`;
        const dropped = removals({ ...flags, react: false });
        for (const file of listFiles(root).filter((f) => f.startsWith(prefix))) {
            const out = outputName(file.slice(prefix.length));
            if (isRemoved(out, dropped)) continue;
            copyFile(join(root, file), join(target, out), flags, file);
            written.add(out);
        }
    }

    // Whole-file swaps for a template, e.g. the API-only routes/web.go.
    // A frontend-specific overlay (barebone-react) wins over the shared one.
    for (const flag of ['barebone', 'api', 'views']) {
        if (!flags[flag]) continue;
        const react = join(CLI_ROOT, 'overlays', `${flag}-react`);
        const dir = flags.react && existsSync(react) ? react : join(CLI_ROOT, 'overlays', flag);
        if (!existsSync(dir)) continue;
        const label = relative(join(CLI_ROOT, 'overlays'), dir);
        for (const file of listFiles(dir)) copyFile(join(dir, file), join(target, outputName(file)), flags, `overlays/${label}/${file}`);
    }

    edit(target, '.env.example', (text) => configureEnv(text, opts, name));
    edit(target, 'resources/css/app.css', (text) => setTheme(text, opts.theme));
    edit(target, 'package.json', (text) => setPackageName(text, name));
    dropTestTools(target, flags);
    if (!flags.ssr) for (const [file, change] of Object.entries(CLIENT_RENDERING)) edit(target, file, change);
    if (flags.api || flags.views) edit(target, 'skills-lock.json', (text) => dropSkills(text, FRONTEND_SKILLS));
    if (flags.react) {
        edit(target, 'skills-lock.json', (text) => dropSkills(text, SVELTE_SKILLS));
        edit(target, 'resources/css/app.css', (text) => text.replace("@import 'shadcn-svelte/tailwind.css';\n", ''));
    }

    const composeFile = compose(opts);
    if (composeFile) writeFileSync(join(target, 'compose.yaml'), composeFile);
    else rmSync(join(target, 'compose.yaml'), { force: true });

    const readme = readFileSync(join(CLI_ROOT, 'templates', 'README.md'), 'utf8');
    writeFileSync(join(target, 'README.md'), renderReadme(readme, opts, name, flags));

    usePackageManager(target, opts.packageManager ?? 'npm');

    const leftover = listFiles(target).filter((file) => {
        const text = readFileSync(join(target, file), 'utf8');
        return /@lgs[\s-]/.test(text);
    });
    if (leftover.length) throw new Error(`Unprocessed template markers in ${leftover.join(', ')}`);

    return { files: written.size, removed };
}

// The npm scripts and packages of each test tool (see TESTING in options.js).
// Svelte and React list different Testing Library packages; a name that is
// not in package.json is skipped.
const TEST_TOOLS = {
    vitest: { scripts: ['test'], packages: ['vitest', 'jsdom', '@testing-library/svelte', '@testing-library/react', '@testing-library/dom'] },
    playwright: { scripts: ['test:e2e'], packages: ['@playwright/test'] },
};

// dropTestTools takes the tools that were not picked out of package.json and
// package-lock.json, so npm ci still installs exactly what package.json lists.
function dropTestTools(target, flags) {
    const dropped = Object.keys(TESTING).filter((tool) => !flags[tool]).map((tool) => TEST_TOOLS[tool]);
    if (!dropped.length) return;
    const packages = dropped.flatMap((tool) => tool.packages);
    edit(target, 'package.json', (text) => dropPackages(text, packages, dropped.flatMap((tool) => tool.scripts)));
    edit(target, 'package-lock.json', (text) => pruneLockfile(text, packages));
}

// Files whose npm commands follow the picked package manager. The
// shadcn-svelte skill already lists all three runners, so it stays as is.
const COMMAND_FILES = [
    'package.json',
    'README.md',
    'AGENTS.md',
    'main.go',
    'playwright.config.ts',
    'eslint.config.js',
    'bootstrap/assets.go',
    '.agents/skills/inertia-frontend/SKILL.md',
    '.agents/skills/svelte-code-writer/SKILL.md',
    '.agents/skills/shadcn/SKILL.md',
];

function usePackageManager(target, pm) {
    if (pm === 'npm') return;
    for (const file of COMMAND_FILES) edit(target, file, (text) => rewriteCommands(text, pm));
    edit(target, 'docs/installation.md', (text) => installGuideFor(text, pm));
    edit(target, 'Dockerfile', (text) => dockerfileFor(text, pm));
    edit(target, '.github/workflows/ci.yml', (text) => ciFor(text, pm));
}

export function renderReadme(text, opts, name, flags) {
    const values = {
        name,
        template: TEMPLATES[opts.template].split(':')[0],
        frontend: opts.frontend ? FRONTENDS[opts.frontend] : '',
        databases: opts.databases.map((db) => DATABASES[db]).join(', '),
        theme: THEMES[opts.theme],
        rendering: opts.rendering ? RENDERINGS[opts.rendering].split(':')[0] : '',
        features: (opts.features ?? []).map((feature) => FEATURES[feature].split(':')[0]).join(', ') || 'None',
        testing: (opts.testing ?? []).map((tool) => TESTING[tool].split(':')[0]).join(', ') || 'None',
    };
    return applyMarkers(text, flags, 'README.md').replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? '');
}

export function cleanup(target) {
    rmSync(target, { recursive: true, force: true });
}
