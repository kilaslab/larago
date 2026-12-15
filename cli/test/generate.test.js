import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { generate } from '../src/generate.js';
import { normalize } from '../src/options.js';
import { agentPrompt, commandFor } from '../src/prompt.js';

function make(choices) {
    const root = mkdtempSync(join(tmpdir(), 'lgs-gen-'));
    const target = join(root, 'acme');
    generate({ target, opts: normalize(choices), name: 'acme' });
    const read = (file) => readFileSync(join(target, file), 'utf8');
    const has = (file) => existsSync(join(target, file));
    return { read, has, done: () => rmSync(root, { recursive: true, force: true }) };
}

test('dashboard keeps the admin screens and drops maintainer files', () => {
    const app = make({ template: 'dashboard', databases: ['sqlite'], theme: 'ocean' });
    try {
        assert.ok(app.has('resources/js/pages/Users/Index.svelte'));
        assert.ok(app.has('usecases/user_usecase.go'));
        assert.ok(!app.has('cli'));
        assert.ok(!app.has('compose.yaml'));
        assert.ok(!app.has('services/mongodb'));
        assert.match(app.read('resources/css/app.css'), /themes\/ocean\.css/);
        assert.match(app.read('bootstrap/app.go'), /sqlite\.Driver/);
        assert.doesNotMatch(app.read('bootstrap/app.go'), /postgres\.Driver|mysql\.Driver|db\/postgres|@lgs/);
        assert.match(app.read('package.json'), /"name": "acme"/);
    } finally {
        app.done();
    }
});

test('barebone drops the admin screens and swaps the dashboard page', () => {
    const app = make({ template: 'barebone', databases: ['mysql', 'mongo'] });
    try {
        assert.ok(!app.has('resources/js/pages/Users'));
        assert.ok(!app.has('usecases'));
        assert.ok(!app.has('models/user_access_level.go'));
        assert.match(app.read('resources/js/pages/Dashboard.svelte'), /EmptyState/);
        assert.doesNotMatch(app.read('models/user.go'), /UserAccessLevel/);
        assert.ok(app.has('services/mongodb/mongodb.go'));
        assert.match(app.read('.env.example'), /^DATABASE_URL=mysql:\/\//m);
        assert.match(app.read('.env.example'), /^MONGO_URL=mongodb:/m);
        assert.match(app.read('compose.yaml'), /mysql:8\.4[\s\S]*mongo:8/);
    } finally {
        app.done();
    }
});

test('api drops the frontend and keeps token auth', () => {
    const app = make({ template: 'api', databases: ['postgres', 'redis'] });
    try {
        assert.ok(!app.has('package.json'));
        assert.ok(!app.has('resources/js'));
        assert.ok(!app.has('.agents/skills/svelte-code-writer'));
        assert.ok(!app.has('handlers/auth_handler.go'));
        assert.ok(app.has('handlers/apitokens/apitokens.go'));
        assert.match(app.read('routes/web.go'), /"api": "\/api"/);
        assert.doesNotMatch(app.read('skills-lock.json'), /svelte/);
        assert.doesNotMatch(app.read('Dockerfile'), /npm/);
        assert.doesNotMatch(app.read('.github/workflows/ci.yml'), /npm/);
        assert.match(app.read('.env.example'), /^SESSION_DRIVER=redis$/m);
        assert.doesNotMatch(app.read('.env.example'), /MONGO_URL/);
        assert.doesNotMatch(app.read('README.md'), /npm|@lgs/);
    } finally {
        app.done();
    }
});

test('the agent prompt carries the exact command', () => {
    const opts = normalize({ template: 'barebone', databases: ['postgres'], theme: 'mono' });
    assert.equal(commandFor(opts, 'acme'), 'npx create-laravel-go-svelte@latest acme --template barebone --db postgres --theme mono --yes');
    assert.match(agentPrompt(opts, 'acme'), /--template barebone --db postgres --theme mono --yes/);
    assert.match(agentPrompt(opts, 'acme'), /npm run check and npm run build/);
    assert.match(agentPrompt(null), /Ask me these five questions/);
});

test('commands follow the picked package manager', () => {
    const opts = normalize({ template: 'dashboard', databases: ['sqlite'], packageManager: 'pnpm' });
    assert.equal(commandFor(opts, 'acme'), 'pnpm dlx create-laravel-go-svelte@latest acme --template dashboard --db sqlite --theme loopo --pm pnpm --yes');
    assert.match(agentPrompt(opts, 'acme'), /pnpm run check and pnpm run build/);
    const bun = normalize({ template: 'barebone', packageManager: 'bun' });
    assert.match(commandFor(bun, 'acme'), /^bunx create-laravel-go-svelte@latest .* --pm bun --yes$/);
    // The api template has no frontend, so the package manager plays no part.
    const api = normalize({ template: 'api', packageManager: 'bun' });
    assert.equal(commandFor(api, 'acme'), 'npx create-laravel-go-svelte@latest acme --template api --db sqlite --yes');
});

// Files that mention the package manager in a generated UI project.
const PM_FILES = ['package.json', 'README.md', 'AGENTS.md', 'docs/installation.md', 'Dockerfile', '.github/workflows/ci.yml', '.agents/skills/inertia-frontend/SKILL.md', '.agents/skills/svelte-code-writer/SKILL.md'];

for (const [pm, lockfile] of [['pnpm', 'pnpm-lock.yaml'], ['bun', 'bun.lock']]) {
    test(`${pm} projects use ${pm} everywhere`, () => {
        const app = make({ template: 'dashboard', databases: ['sqlite'], packageManager: pm });
        try {
            for (const file of PM_FILES) {
                assert.doesNotMatch(app.read(file), /\bnpm (run|ci|create)\b|\bnpm install(?! -g pnpm)|\bnpx\b|package-lock/, file);
            }
            const pkg = JSON.parse(app.read('package.json'));
            assert.match(pkg.scripts.dev, new RegExp(`"${pm} run dev:server"`));
            assert.match(pkg.scripts.check, new RegExp(`^${pm} run types:check`));
            const docker = app.read('Dockerfile');
            assert.match(docker, new RegExp(`COPY package\\.json ${lockfile.replace('.', '\\.')} \\./`));
            assert.match(docker, new RegExp(`RUN ${pm} install --frozen-lockfile`));
            assert.match(docker, new RegExp(`${pm} run build`));
            const ci = app.read('.github/workflows/ci.yml');
            assert.match(ci, new RegExp(`- run: ${pm} install --frozen-lockfile`));
            assert.match(ci, new RegExp(`- run: ${pm} run check`));
            assert.match(ci, pm === 'pnpm' ? /pnpm\/action-setup@v4[\s\S]*cache: pnpm/ : /oven-sh\/setup-bun@v2/);
            assert.match(app.read('docs/installation.md'), new RegExp(`\\| ${pm === 'pnpm' ? 'pnpm' : 'Bun'} \\|`));
            // The lockfile is converted at install time, so the template's npm one is still here.
            assert.ok(app.has('package-lock.json'));
        } finally {
            app.done();
        }
    });
}

test('npm projects keep the template as it is', () => {
    const app = make({ template: 'barebone', databases: ['sqlite'] });
    try {
        assert.match(app.read('Dockerfile'), /RUN npm ci/);
        assert.match(app.read('.github/workflows/ci.yml'), /cache: npm/);
        assert.doesNotMatch(app.read('.github/workflows/ci.yml'), /pnpm|setup-bun|bun (install|run)/);
        assert.match(JSON.parse(app.read('package.json')).scripts.dev, /"npm run dev:server"/);
    } finally {
        app.done();
    }
});

test('ESLint + Prettier is the default linter', () => {
    const app = make({ template: 'dashboard' });
    try {
        const pkg = JSON.parse(app.read('package.json'));
        assert.ok(app.has('eslint.config.js') && app.has('.prettierrc.json'));
        assert.ok(pkg.devDependencies['eslint-plugin-svelte'] && pkg.devDependencies['prettier-plugin-svelte']);
        assert.equal(pkg.scripts.lint, 'eslint .');
        assert.match(app.read('AGENTS.md'), /svelte-check \+ ESLint \+ Prettier/);
    } finally {
        app.done();
    }
});

test('Biome replaces ESLint and Prettier', () => {
    const opts = normalize({ template: 'barebone', lint: 'biome' });
    assert.match(commandFor(opts, 'acme'), /--lint biome --yes$/);
    const app = make({ template: 'barebone', lint: 'biome', packageManager: 'pnpm' });
    try {
        const pkg = JSON.parse(app.read('package.json'));
        assert.ok(!app.has('eslint.config.js') && !app.has('.prettierrc.json') && app.has('biome.json'));
        assert.deepEqual(Object.keys(pkg.devDependencies).filter((d) => /eslint|prettier/.test(d)), []);
        assert.ok(pkg.devDependencies['@biomejs/biome']);
        assert.equal(pkg.scripts.check, 'pnpm run types:check && biome check resources/js resources/css');
        assert.match(app.read('AGENTS.md'), /svelte-check \+ Biome\)/);
        assert.doesNotMatch(app.read('README.md') + app.read('AGENTS.md'), /ESLint|Prettier/);
    } finally {
        app.done();
    }
});

test('oxc pairs Oxlint with Prettier', () => {
    const app = make({ template: 'dashboard', lint: 'oxc' });
    try {
        const pkg = JSON.parse(app.read('package.json'));
        assert.ok(!app.has('eslint.config.js') && app.has('.prettierrc.json') && app.has('.oxlintrc.json'));
        assert.ok(pkg.devDependencies.oxlint && pkg.devDependencies['prettier-plugin-svelte'] && !pkg.devDependencies.eslint);
        assert.equal(pkg.scripts.lint, 'oxlint resources/js');
        assert.match(app.read('AGENTS.md'), /svelte-check \+ Oxlint \+ Prettier\)/);
    } finally {
        app.done();
    }
});

test('the api template has no linter to pick', () => {
    const opts = normalize({ template: 'api', lint: 'biome' });
    assert.doesNotMatch(commandFor(opts, 'acme'), /--lint/);
    const app = make({ template: 'api', lint: 'biome' });
    try {
        assert.ok(!app.has('biome.json') && !app.has('eslint.config.js'));
    } finally {
        app.done();
    }
});
