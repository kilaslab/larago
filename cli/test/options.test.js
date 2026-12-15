import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCli } from '../src/args.js';
import { flagsFor, normalize } from '../src/options.js';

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
