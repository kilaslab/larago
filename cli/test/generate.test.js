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
    assert.match(agentPrompt(null), /Ask me these three questions/);
});
