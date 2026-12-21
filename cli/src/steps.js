import { commandsFor } from './pm.js';

// The seeder creates this user in every template.
export const DEMO_LOGIN = { email: 'test@example.com', password: 'password' };

// nextSteps lists what is left to run in the new project, given what the CLI
// already did (goDone: go mod tidy, .env, key and, for SQLite, migrate;
// installed: the frontend packages).
export function nextSteps(opts, { directory, goDone = false, installed = false }) {
    const pm = commandsFor(opts.packageManager ?? 'npm');
    const steps = [`cd ${directory}`];
    if (opts.databases.some((db) => db !== 'sqlite')) steps.push('docker compose up -d');
    if (!goDone) steps.push('go mod tidy', 'cp .env.example .env', 'go run . key:generate');
    if (!goDone || opts.primary !== 'sqlite') steps.push('go run . migrate --seed');
    if (opts.template !== 'api') {
        if (!installed) steps.push(pm.install);
        steps.push(`${pm.run} dev`);
    } else {
        steps.push('go run github.com/air-verse/air@v1.67.4');
    }
    return steps;
}

// signIn says how to log in once the server runs.
export function signIn(opts) {
    const { email, password } = DEMO_LOGIN;
    if (opts.template !== 'api') return `Open http://localhost:8000 and sign in as ${email} / ${password}`;
    return `Get a token: curl -X POST http://localhost:8000/api/login -H 'Content-Type: application/json' -d '{"email":"${email}","password":"${password}"}'`;
}

// verifyCommands are the checks an agent (or CI) runs to know the project is
// healthy after a change.
export function verifyCommands(opts) {
    const commands = ['go vet ./...', 'go test ./...'];
    if (opts.template !== 'api') {
        const { run } = commandsFor(opts.packageManager ?? 'npm');
        // The views template has no type checker or linter, only the Vite build.
        if (opts.template !== 'views') commands.push(`${run} check`);
        commands.push(`${run} build`);
        if (opts.testing?.includes('vitest')) commands.push(`${run} test`);
    }
    return commands;
}
