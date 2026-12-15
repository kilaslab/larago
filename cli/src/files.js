// Edits that are easier as code than as markers: .env.example, compose.yaml,
// the colour preset, package.json, the agent skills lock and the package
// manager's commands.

import { commandsFor, rewriteCommands } from './pm.js';

const DATABASE_URLS = {
    sqlite: 'sqlite:storage/database.sqlite',
    postgres: 'postgres://laravel:secret@127.0.0.1:5432/laravel?sslmode=disable',
    mysql: 'mysql://laravel:secret@127.0.0.1:3306/laravel',
};

function setEnv(text, key, value) {
    const line = new RegExp(`^${key}=.*$`, 'm');
    return line.test(text) ? text.replace(line, `${key}=${value}`) : `${text.trimEnd()}\n${key}=${value}\n`;
}

export function configureEnv(text, opts, name) {
    const sql = opts.databases.filter((db) => db in DATABASE_URLS);
    const urlBlock = [
        '# Database. The scheme picks the driver: sqlite:, postgres://, mysql:// or mariadb://.',
        ...sql.map((db, i) => `${i === 0 ? '' : '# '}DATABASE_URL=${DATABASE_URLS[db]}`),
    ].join('\n');
    // Replace the commented database examples in the template with the picked ones.
    let env = text.replace(/^# SQLite \(default\)[\s\S]*?(?=^DB_READ_HOSTS=)/m, `${urlBlock}\n`);

    env = setEnv(env, 'APP_NAME', JSON.stringify(name));
    if (opts.databases.includes('redis')) {
        for (const key of ['SESSION_DRIVER', 'CACHE_STORE', 'QUEUE_CONNECTION']) env = setEnv(env, key, 'redis');
    }
    if (!opts.databases.includes('mongo')) {
        env = env.replace(/^# MongoDB \(optional\)[^\n]*\nMONGO_URL=[^\n]*\nMONGO_DATABASE=[^\n]*\n\n?/m, '');
    } else {
        env = setEnv(env, 'MONGO_URL', 'mongodb://127.0.0.1:27017');
    }
    if (opts.template === 'api') {
        env = env.replace(/^INERTIA_SSR=.*\n\n?/m, '').replace(/^VITE_[^\n]*\n/gm, '');
    }
    return env;
}

const SERVICES = {
    postgres: `  postgres:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: laravel
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: laravel
    ports: ['5432:5432']
    volumes: [postgres:/var/lib/postgresql/data]`,
    mysql: `  mysql:
    image: mysql:8.4
    environment:
      MYSQL_DATABASE: laravel
      MYSQL_USER: laravel
      MYSQL_PASSWORD: secret
      MYSQL_ROOT_PASSWORD: secret
    ports: ['3306:3306']
    volumes: [mysql:/var/lib/mysql]`,
    mongo: `  mongo:
    image: mongo:8
    ports: ['27017:27017']
    volumes: [mongo:/data/db]`,
    redis: `  redis:
    image: redis:8-alpine
    ports: ['6379:6379']
    volumes: [redis:/data]`,
};

// compose returns a Docker Compose file for the picked servers, or null when
// SQLite alone needs none.
export function compose(opts) {
    const picked = opts.databases.filter((db) => db in SERVICES);
    if (!picked.length) return null;
    return [
        '# Local database servers for development: docker compose up -d',
        'services:',
        picked.map((db) => SERVICES[db]).join('\n\n'),
        '',
        'volumes:',
        ...picked.map((db) => `  ${db}:`),
        '',
    ].join('\n');
}

export function setTheme(css, theme) {
    return css.replace(/@import '\.\/themes\/[\w-]+\.css';/, `@import './themes/${theme}.css';`);
}

export function setPackageName(json, name) {
    const pkg = JSON.parse(json);
    return `${JSON.stringify({ name: slug(name), ...pkg }, null, 4)}\n`;
}

export function dropSkills(json, skills) {
    const lock = JSON.parse(json);
    for (const skill of skills) delete lock.skills?.[skill];
    return `${JSON.stringify(lock, null, 2)}\n`;
}

export function slug(name) {
    return (
        name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'app'
    );
}

// The Dockerfile's frontend stage for pnpm and Bun. npm is what the template
// ships. Bun's binary is copied into the Node image, because Vite and
// svelte-check still start through node.
const DOCKER_SETUP = {
    pnpm: 'RUN npm install -g pnpm@10',
    bun: 'COPY --from=oven/bun:1-alpine /usr/local/bin/bun /usr/local/bin/bun',
};

export function dockerfileFor(text, pm) {
    if (pm === 'npm') return text;
    const c = commandsFor(pm);
    return text
        .replace(/^(WORKDIR \/app\n)(\nCOPY package\.json package-lock\.json \.\/)/m, `$1${DOCKER_SETUP[pm]}\n$2`)
        .replace('COPY package.json package-lock.json ./', `COPY package.json ${c.lockfile} ./`)
        .replace(/^RUN npm ci$/m, `RUN ${c.ci}`)
        .replace(/npm run build/g, `${c.run} build`);
}

// The generated project's CI workflow, set up for the picked package manager.
export function ciFor(text, pm) {
    if (pm === 'npm') return text;
    const c = commandsFor(pm);
    let out = text;
    if (pm === 'pnpm') {
        out = out.replace(
            /^( *)- uses: actions\/setup-node@v4\n/m,
            '$1- uses: pnpm/action-setup@v4\n$1  with:\n$1    version: 10\n$1- uses: actions/setup-node@v4\n',
        );
        out = out.replace(/^( *)cache: npm$/m, '$1cache: pnpm');
    } else {
        out = out.replace(/^( *)cache: npm\n/m, '');
        out = out.replace(/^( *)- uses: actions\/setup-node@v4\n((?:\1 {2}.*\n)*)/m, '$1- uses: actions/setup-node@v4\n$2$1- uses: oven-sh/setup-bun@v2\n');
    }
    return out
        .replace(/^( *- run: )npm ci$/m, `$1${c.ci}`)
        .replace(/^( *- run: )npm run /gm, `$1${c.run} `);
}

const REQUIREMENT = {
    pnpm: '| pnpm | 10 or later (`npm install -g pnpm`) | `pnpm --version` |',
    bun: '| Bun | 1.2 or later ([bun.sh](https://bun.sh)) | `bun --version` |',
};

// installGuideFor swaps the npm row in docs/installation.md's requirements.
export function installGuideFor(text, pm) {
    if (pm === 'npm') return text;
    return rewriteCommands(text.replace(/^\| npm \| comes with Node\.js \| `npm --version` \|$/m, REQUIREMENT[pm]), pm);
}
