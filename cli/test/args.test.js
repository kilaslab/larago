import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseCli } from '../src/args.js';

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
