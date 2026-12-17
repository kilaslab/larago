import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseCli } from '../src/args.js';
import { main } from '../src/main.js';

test('install and git are left to the wizard unless a flag settles them', () => {
    const none = parseCli(['my-app']);
    assert.equal(none.installGiven, false);
    assert.equal(none.install, true);
    assert.equal(none.git, undefined);

    const off = parseCli(['my-app', '--no-install', '--no-git']);
    assert.equal(off.installGiven, true);
    assert.equal(off.install, false);
    assert.equal(off.git, false);

    assert.equal(parseCli(['--git']).git, true);
});

test('--print-prompt reports a bad option in one line', async () => {
    for (const option of ['--features', '--testing']) {
        const errors = [];
        const original = console.error;
        console.error = (message) => errors.push(message);
        try {
            assert.equal(await main(['--print-prompt', option, 'bogus']), 1);
        } finally {
            console.error = original;
        }
        assert.equal(errors.length, 1, option);
        assert.doesNotMatch(errors[0], /\n/);
    }
});

test('reads --rendering', () => {
    assert.equal(parseCli(['-r', 'CSR']).rendering, 'csr');
    assert.equal(parseCli(['--rendering', 'ssr']).rendering, 'ssr');
    assert.equal(parseCli([]).rendering, undefined);
});
