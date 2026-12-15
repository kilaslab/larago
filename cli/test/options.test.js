import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCli } from '../src/args.js';
import { flagsFor, normalize } from '../src/options.js';
import { detectPackageManager, rewriteCommands } from '../src/pm.js';

test('parses flags, aliases and the directory', () => {
    const cli = parseCli(['my-app', '-t', 'api', '--db', 'pg, Mongodb,redis', '-y', '--no-install']);
    assert.equal(cli.directory, 'my-app');
    assert.equal(cli.template, 'api');
    assert.deepEqual(cli.databases, ['postgres', 'mongo', 'redis']);
    assert.equal(cli.yes, true);
    assert.equal(cli.install, false);
});

test('fills defaults', () => {
    assert.deepEqual(normalize({}), {
        template: 'dashboard',
        theme: 'loopo',
        packageManager: 'npm',
        lint: 'eslint',
        databases: ['sqlite'],
        primary: 'sqlite',
        notes: [],
    });
});

test('adds SQLite when no SQL database is picked', () => {
    const opts = normalize({ databases: ['redis', 'mongo'] });
    assert.deepEqual(opts.databases, ['sqlite', 'mongo', 'redis']);
    assert.equal(opts.notes.length, 1);
});

test('orders databases and picks the first SQL one as primary', () => {
    const opts = normalize({ databases: ['mysql', 'postgres'] });
    assert.deepEqual(opts.databases, ['postgres', 'mysql']);
    assert.equal(opts.primary, 'postgres');
});

test('rejects unknown choices', () => {
    assert.throws(() => normalize({ template: 'nope' }), /Unknown template/);
    assert.throws(() => normalize({ theme: 'pink' }), /Unknown theme/);
    assert.throws(() => normalize({ databases: ['oracle'] }), /Unknown database/);
    assert.throws(() => normalize({ packageManager: 'yarn' }), /Unknown package manager/);
    assert.throws(() => normalize({ lint: 'tslint' }), /Unknown linter/);
    assert.equal(normalize({}).lint, 'eslint');
    assert.equal(parseCli(['--lint', 'Biome']).lint, 'biome');
});

test('derives marker flags', () => {
    assert.deepEqual(flagsFor(normalize({ template: 'api', databases: ['postgres', 'redis'] })), {
        dashboard: false,
        barebone: false,
        api: true,
        ui: false,
        sqlite: false,
        postgres: true,
        mysql: false,
        mongo: false,
        redis: true,
    });
});

test('reads the package manager flag', () => {
    assert.equal(parseCli(['--pm', 'PNPM']).packageManager, 'pnpm');
    assert.equal(parseCli(['--package-manager', 'bun']).packageManager, 'bun');
    assert.equal(parseCli([]).packageManager, undefined);
});

test('detects the package manager that ran the create command', () => {
    assert.equal(detectPackageManager('pnpm/10.28.0 npm/? node/v22.23.5 linux x64'), 'pnpm');
    assert.equal(detectPackageManager('bun/1.4.4 npm/? node/v24.3.0 linux x64'), 'bun');
    assert.equal(detectPackageManager('npm/11.6.0 node/v22.23.5 linux x64 workspaces/false'), 'npm');
    assert.equal(detectPackageManager('yarn/4.12.0 npm/? node/v22.23.5 linux x64'), 'npm');
    assert.equal(detectPackageManager(undefined), 'npm');
});

test('rewrites npm commands for the picked package manager', () => {
    const text = 'npm install\nnpm ci\nnpm run dev\nnpx shadcn-svelte@latest add\nnpm create laravel-go-svelte@latest app';
    assert.equal(rewriteCommands(text, 'npm'), text);
    assert.equal(
        rewriteCommands(text, 'pnpm'),
        'pnpm install\npnpm install --frozen-lockfile\npnpm run dev\npnpm dlx shadcn-svelte@latest add\npnpm create laravel-go-svelte app',
    );
    assert.equal(
        rewriteCommands(text, 'bun'),
        'bun install\nbun install --frozen-lockfile\nbun run dev\nbunx shadcn-svelte@latest add\nbun create laravel-go-svelte app',
    );
});
