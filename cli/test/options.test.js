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
        frontend: 'svelte',
        theme: 'loopo',
        packageManager: 'npm',
        databases: ['sqlite'],
        features: [],
        primary: 'sqlite',
        notes: [],
    });
});

test('reads and checks account features', () => {
    assert.deepEqual(parseCli(['--features', 'Verification']).features, ['verification']);
    assert.deepEqual(parseCli(['--features', 'none']).features, []);
    assert.equal(parseCli([]).features, undefined);
    assert.deepEqual(normalize({ features: ['verification', 'verification'] }).features, ['verification']);
    assert.deepEqual(normalize({ features: [] }).features, []);
    assert.throws(() => normalize({ features: ['teams'] }), /Unknown feature "teams"/);
    assert.throws(() => normalize(parseCli(['--features', 'none,verification'])), /features or none, not both/);

    assert.equal(flagsFor(normalize({ features: ['verification'] })).verification, true);
    assert.equal(flagsFor(normalize({ template: 'barebone', frontend: 'react', features: ['verification'] })).verification, true);
    assert.equal(flagsFor(normalize({})).verification, false);

    assert.deepEqual(parseCli(['--features', 'two-factor,verification']).features, ['two-factor', 'verification']);
    assert.deepEqual(normalize({ features: ['two-factor', 'verification'] }).features, ['verification', 'two-factor']);
    assert.equal(flagsFor(normalize({ features: ['two-factor'] }))['two-factor'], true);
    assert.equal(flagsFor(normalize({ features: ['two-factor'] })).verification, false);

    const api = normalize({ template: 'api', features: ['verification'] });
    assert.deepEqual(api.features, []);
    assert.match(api.notes[0], /Ignored --features verification: the api template has no account pages/);
    assert.equal(flagsFor(api).verification, false);
});

test('picks the frontend, and the api template has none', () => {
    assert.equal(normalize({ frontend: 'react' }).frontend, 'react');
    assert.equal(normalize({ template: 'api' }).frontend, null);
    assert.match(normalize({ template: 'api', frontend: 'react' }).notes[0], /Ignored --frontend react/);
    assert.throws(() => normalize({ frontend: 'vue' }), /Unknown frontend/);
    assert.equal(parseCli(['--frontend', 'React']).frontend, 'react');
    assert.equal(parseCli(['-f', 'react']).frontend, 'react');
    const react = flagsFor(normalize({ template: 'barebone', frontend: 'react' }));
    assert.equal(react.react, true);
    assert.equal(react.svelte, false);
    assert.equal(flagsFor(normalize({})).svelte, true);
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
});

test('derives marker flags', () => {
    assert.deepEqual(flagsFor(normalize({ template: 'api', databases: ['postgres', 'redis'] })), {
        dashboard: false,
        barebone: false,
        api: true,
        ui: false,
        svelte: false,
        react: false,
        sqlite: false,
        postgres: true,
        mysql: false,
        mongo: false,
        redis: true,
        verification: false,
        'two-factor': false,
        'api-tokens': false,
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
    const text = 'npm install\nnpm ci\nnpm run dev\nnpx shadcn-svelte@latest add\nnpm create larago@latest app';
    assert.equal(rewriteCommands(text, 'npm'), text);
    assert.equal(
        rewriteCommands(text, 'pnpm'),
        'pnpm install\npnpm install --frozen-lockfile\npnpm run dev\npnpm dlx shadcn-svelte@latest add\npnpm create larago app',
    );
    assert.equal(
        rewriteCommands(text, 'bun'),
        'bun install\nbun install --frozen-lockfile\nbun run dev\nbunx shadcn-svelte@latest add\nbun create larago app',
    );
});
