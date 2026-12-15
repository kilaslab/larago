// Swaps the template's ESLint + Prettier setup for the picked linter.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { LINTER_LABELS } from './lint.js';

const ESLINT_DEPS = ['eslint', '@eslint/js', 'eslint-plugin-svelte', 'typescript-eslint', 'globals', 'eslint-config-prettier'];
const PRETTIER_DEPS = ['prettier', 'prettier-plugin-svelte'];

const PATHS = 'resources/js resources/css';
const TYPES = 'npm run types:check';

const BIOME_CONFIG = {
    $schema: './node_modules/@biomejs/biome/configuration_schema.json',
    files: { includes: ['resources/js/**', 'resources/css/**'] },
    formatter: { indentStyle: 'space', indentWidth: 4, lineWidth: 120 },
    javascript: { formatter: { quoteStyle: 'single' } },
    css: { parser: { tailwindDirectives: true } },
    // Svelte files go through Biome's HTML support, still marked experimental.
    html: { experimentalFullSupportEnabled: true, formatter: { enabled: true, indentScriptAndStyle: true } },
    linter: {
        enabled: true,
        rules: {
            recommended: true,
            // svelte-check already runs the Svelte compiler's a11y checks; these
            // overlap with them and flag patterns the dashboard uses on purpose.
            a11y: {
                noAutofocus: 'off',
                useSemanticElements: 'warn',
                noLabelWithoutControl: 'warn',
                noInteractiveElementToNoninteractiveRole: 'warn',
            },
            suspicious: { noExplicitAny: 'warn' },
            style: { noNonNullAssertion: 'warn' },
        },
    },
};

const OXLINT_CONFIG = {
    $schema: './node_modules/oxlint/configuration_schema.json',
    plugins: ['typescript', 'unicorn', 'oxc', 'import'],
    categories: { correctness: 'error' },
    env: { browser: true, node: true },
    ignorePatterns: ['public/**', 'bootstrap/ssr/**', 'storage/**'],
};

export const LINT_VERSIONS = { '@biomejs/biome': '^2.6.11', oxlint: '^1.98.0' };

const SETUPS = {
    biome: {
        drop: [...ESLINT_DEPS, ...PRETTIER_DEPS],
        add: ['@biomejs/biome'],
        remove: ['eslint.config.js', '.prettierrc.json'],
        files: { 'biome.json': BIOME_CONFIG },
        scripts: {
            lint: `biome lint ${PATHS}`,
            format: `biome format --write ${PATHS}`,
            check: `${TYPES} && biome check ${PATHS}`,
            'check:fix': `biome check --write ${PATHS}`,
        },
    },
    oxc: {
        drop: ESLINT_DEPS,
        add: ['oxlint'],
        remove: ['eslint.config.js'],
        files: { '.oxlintrc.json': OXLINT_CONFIG },
        scripts: {
            lint: 'oxlint resources/js',
            format: `prettier --write ${PATHS}`,
            check: `${TYPES} && npm run lint && prettier --check ${PATHS}`,
            'check:fix': 'oxlint resources/js --fix && npm run format',
        },
    },
};

// Lines in the docs and agent files that name the tools.
const MENTIONS = [
    ['(svelte-check + ESLint + Prettier)', (label) => `(svelte-check + ${label})`],
    ['`svelte-check`, ESLint and Prettier', (label) => `\`svelte-check\` and ${label}`],
    ['# svelte-check, ESLint and Prettier check', (label) => `# svelte-check and ${label}`],
    ['# ESLint fix and Prettier write', (label) => `# ${label} fixes and formatting`],
];
const MENTION_FILES = ['AGENTS.md', 'README.md', '.agents/skills/inertia-frontend/SKILL.md'];

export function useLinter(target, lint) {
    const setup = SETUPS[lint];
    if (!setup || !existsSync(join(target, 'package.json'))) return;

    const pkgPath = join(target, 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    for (const dep of setup.drop) delete pkg.devDependencies[dep];
    for (const dep of setup.add) pkg.devDependencies[dep] = LINT_VERSIONS[dep];
    pkg.devDependencies = Object.fromEntries(Object.entries(pkg.devDependencies).sort(([a], [b]) => a.localeCompare(b)));
    Object.assign(pkg.scripts, setup.scripts);
    writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 4)}\n`);

    for (const file of setup.remove) rmSync(join(target, file), { force: true });
    for (const [file, config] of Object.entries(setup.files)) {
        writeFileSync(join(target, file), `${JSON.stringify(config, null, 4)}\n`);
    }

    const label = LINTER_LABELS[lint];
    for (const file of MENTION_FILES) {
        const path = join(target, file);
        if (!existsSync(path)) continue;
        let text = readFileSync(path, 'utf8');
        for (const [from, to] of MENTIONS) text = text.split(from).join(to(label));
        writeFileSync(path, text);
    }
}

// Biome formats differently from Prettier, so a Biome project is reformatted
// once after its packages are installed.
export const needsReformat = (lint) => lint === 'biome';
