import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseCli } from '../src/args.js';
import { normalize } from '../src/options.js';
import { nextSteps, signIn, verifyCommands } from '../src/steps.js';

test('next steps after a full install only start the dev server', () => {
    const opts = normalize({ template: 'dashboard', databases: ['sqlite'] });
    assert.deepEqual(nextSteps(opts, { directory: 'app', goDone: true, installed: true }), ['cd app', 'npm run dev']);
});

test('next steps without install list every setup command for the picked package manager', () => {
    const opts = normalize({ template: 'barebone', databases: ['postgres', 'redis'], packageManager: 'pnpm' });
    assert.deepEqual(nextSteps(opts, { directory: 'app' }), [
        'cd app',
        'docker compose up -d',
        'go mod tidy',
        'cp .env.example .env',
        'go run . key:generate',
        'go run . migrate --seed',
        'pnpm install',
        'pnpm run dev',
    ]);
});

test('a server database still needs migrate after the CLI set up Go', () => {
    const opts = normalize({ template: 'api', databases: ['mysql'] });
    assert.deepEqual(nextSteps(opts, { directory: 'api', goDone: true }), [
        'cd api',
        'docker compose up -d',
        'go run . migrate --seed',
        'go run github.com/air-verse/air@v1.67.4',
    ]);
});

test('sign in and verify follow the template', () => {
    const ui = normalize({ template: 'dashboard', databases: ['sqlite'], packageManager: 'bun' });
    const api = normalize({ template: 'api', databases: ['sqlite'] });
    assert.match(signIn(ui), /localhost:8000 .*test@example\.com \/ password/);
    assert.match(signIn(api), /\/api\/login/);
    assert.deepEqual(verifyCommands(ui), ['go vet ./...', 'go test ./...', 'bun run check', 'bun run build', 'bun run test']);
    const noTests = normalize({ template: 'dashboard', databases: ['sqlite'], testing: ['playwright'] });
    assert.deepEqual(verifyCommands(noTests), ['go vet ./...', 'go test ./...', 'npm run check', 'npm run build']);
    assert.deepEqual(verifyCommands(api), ['go vet ./...', 'go test ./...']);
});

test('--dry-run and --json parse', () => {
    const cli = parseCli(['app', '--dry-run', '--json']);
    assert.equal(cli.dryRun, true);
    assert.equal(cli.json, true);
    assert.equal(parseCli(['app']).dryRun, false);
});
