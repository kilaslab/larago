// Generate every preset and prove it builds and its tests pass.
//   node test/smoke.js                 all cases
//   node test/smoke.js api-full        one case by name
// SMOKE_NODE_MODULES=/path/to/node_modules links an existing install instead
// of running npm ci for every npm UI case (handy locally). pnpm and Bun cases
// always install, because converting the lockfile is what they test.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { generate } from '../src/generate.js';
import { installFrontend } from '../src/install.js';
import { normalize } from '../src/options.js';
import { commandsFor } from '../src/pm.js';

export const CASES = {
    'dashboard-sqlite': { template: 'dashboard', databases: ['sqlite'], theme: 'loopo' },
    'dashboard-postgres-redis': { template: 'dashboard', databases: ['postgres', 'redis'], theme: 'ocean' },
    'dashboard-mysql-redis': { template: 'dashboard', databases: ['mysql', 'redis'], theme: 'forest' },
    'barebone-sqlite-mysql': { template: 'barebone', databases: ['sqlite', 'mysql'], theme: 'forest' },
    'barebone-postgres-mongo': { template: 'barebone', databases: ['postgres', 'mongo'], theme: 'grape' },
    'barebone-all': { template: 'barebone', databases: ['sqlite', 'mongo', 'redis'], theme: 'mono' },
    'api-sqlite': { template: 'api', databases: ['sqlite'] },
    'api-full': { template: 'api', databases: ['postgres', 'mysql', 'mongo', 'redis'] },
    'pnpm-dashboard-sqlite': { template: 'dashboard', databases: ['sqlite'], theme: 'loopo', packageManager: 'pnpm' },
    'bun-barebone-postgres-redis': { template: 'barebone', databases: ['postgres', 'redis'], theme: 'grape', packageManager: 'bun' },
    'react-dashboard-sqlite': { template: 'dashboard', frontend: 'react', databases: ['sqlite'], theme: 'loopo' },
    'react-dashboard-postgres-redis': { template: 'dashboard', frontend: 'react', databases: ['postgres', 'redis'], theme: 'ocean' },
    'react-barebone-mysql-mongo': { template: 'barebone', frontend: 'react', databases: ['mysql', 'mongo'], theme: 'forest' },
    'react-pnpm-dashboard-mysql': { template: 'dashboard', frontend: 'react', databases: ['mysql'], theme: 'grape', packageManager: 'pnpm' },
    'react-bun-barebone-sqlite': { template: 'barebone', frontend: 'react', databases: ['sqlite'], theme: 'mono', packageManager: 'bun' },
    'dashboard-sqlite-postgres-verification': { template: 'dashboard', databases: ['sqlite', 'postgres'], theme: 'loopo', features: ['verification'] },
    'react-barebone-sqlite-verification': { template: 'barebone', frontend: 'react', databases: ['sqlite'], theme: 'ocean', features: ['verification', 'ai'] },
    'dashboard-sqlite-two-factor': { template: 'dashboard', databases: ['sqlite'], theme: 'grape', features: ['two-factor', 'api-tokens', 'terms', 'ai'] },
    'react-dashboard-sqlite-all-features': { template: 'dashboard', frontend: 'react', databases: ['sqlite'], theme: 'loopo', features: ['verification', 'two-factor', 'api-tokens', 'terms', 'ai'] },
    'dashboard-sqlite-csr': { template: 'dashboard', rendering: 'csr', databases: ['sqlite'], theme: 'loopo' },
    'react-barebone-postgres-csr': { template: 'barebone', frontend: 'react', rendering: 'csr', databases: ['postgres'], theme: 'ocean' },
    'views-sqlite': { template: 'views', databases: ['sqlite'], theme: 'loopo' },
    'pnpm-views-postgres-redis': { template: 'views', databases: ['postgres', 'redis'], theme: 'forest', packageManager: 'pnpm' },
};

// Root users, because tests create a database per test process.
const LIVE_URLS = {
    sqlite: 'sqlite:storage/database.sqlite',
    postgres: 'postgres://laravel:secret@127.0.0.1:5432/laravel?sslmode=disable',
    mysql: 'mysql://root:secret@127.0.0.1:3306/laravel',
};

function liveEnv(opts, sql = opts.primary) {
    const env = { DATABASE_URL: LIVE_URLS[sql] };
    if (opts.databases.includes('mongo')) env.MONGO_URL = 'mongodb://127.0.0.1:27017';
    if (opts.databases.includes('redis')) env.REDIS_URL = 'redis://127.0.0.1:6379';
    return env;
}

const sh = (cmd, args, cwd, env = {}) => {
    console.log(`  $ ${cmd} ${args.join(' ')}`);
    execFileSync(cmd, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
};

function smoke(name, choices) {
    const opts = normalize(choices);
    const root = mkdtempSync(join(tmpdir(), 'lgs-smoke-'));
    const target = join(root, name);
    console.log(`\n== ${name}`);
    try {
        generate({ target, opts, name });
        sh('gofmt', ['-w', '.'], target);
        sh('go', ['mod', 'tidy'], target);
        const unformatted = execFileSync('gofmt', ['-l', '.'], { cwd: target, encoding: 'utf8' }).trim();
        if (unformatted) throw new Error(`gofmt changed nothing but still lists: ${unformatted}`);
        sh('go', ['vet', './...'], target);
        sh('go', ['build', '-o', join(root, 'app'), '.'], target);
        copyFileSync(join(target, '.env.example'), join(target, '.env'));
        sh('go', ['run', '.', 'key:generate'], target);
        // Tests need a live database. With SMOKE_LIVE=1 (CI starts the servers)
        // they run once against every SQL database the preset picked, with
        // Mongo and Redis too, so each driver's migrations, CRUD, cache and
        // queue are proven, not only compiled. Without it, only SQLite runs.
        if (process.env.SMOKE_LIVE) {
            for (const sql of opts.databases.filter((db) => db in LIVE_URLS)) {
                console.log(`  -- tests on ${sql}`);
                sh('go', ['test', '-count=1', './...'], target, liveEnv(opts, sql));
            }
        }
        else if (opts.primary === 'sqlite') sh('go', ['test', './...'], target);
        else sh('go', ['test', '-run', '^$', './...'], target);

        if (existsSync(join(target, 'package.json'))) {
            const pm = opts.packageManager;
            const [run, ...runArgs] = commandsFor(pm).run.split(' ');
            // The views template has its own, much smaller package set.
            if (pm === 'npm' && process.env.SMOKE_NODE_MODULES && opts.template !== 'views') symlinkSync(process.env.SMOKE_NODE_MODULES, join(target, 'node_modules'));
            else if (pm === 'npm') sh('npm', ['ci', '--no-audit', '--no-fund'], target);
            else {
                // The same steps the installer runs, then the lockfile must hold.
                installFrontend(target, pm, (cmd, args, cwd) => (sh(cmd, args, cwd), true));
                const { ci, lockfile } = commandsFor(pm);
                if (existsSync(join(target, 'package-lock.json'))) throw new Error('package-lock.json is still there');
                if (!existsSync(join(target, lockfile))) throw new Error(`${lockfile} was not written`);
                const [cmd, ...args] = ci.split(' ');
                sh(cmd, args, target);
                if (!readFileSync(join(target, 'package.json'), 'utf8').includes(`${pm} run dev:server`)) throw new Error(`package.json scripts do not use ${pm}`);
            }
            // The views template has no TypeScript, so no lint or check scripts.
            if (opts.template !== 'views') {
                sh(run, [...runArgs, 'lint'], target);
                sh(run, [...runArgs, 'check'], target);
            }
            sh(run, [...runArgs, opts.rendering === 'ssr' ? 'build:ssr' : 'build'], target);
        }
        console.log(`ok ${name}`);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
}

const only = process.argv.slice(2);
const names = only.length ? only : Object.keys(CASES);
for (const name of names) {
    if (!CASES[name]) throw new Error(`Unknown case ${name}. Cases: ${Object.keys(CASES).join(', ')}`);
    smoke(name, CASES[name]);
}
