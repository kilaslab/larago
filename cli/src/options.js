import { parseArgs } from 'node:util';

export const TEMPLATES = {
    dashboard: 'Dashboard: auth, Loopo analytics dashboard, users, access levels and sidebar menus',
    barebone: 'Barebone: auth and an empty Loopo app shell',
    api: 'API only: Go backend with bearer token auth, no frontend',
};
export const DATABASES = {
    sqlite: 'SQLite',
    postgres: 'PostgreSQL',
    mysql: 'MySQL / MariaDB',
    mongo: 'MongoDB',
    redis: 'Redis (cache, sessions, queues)',
};
export const SQL_DATABASES = ['sqlite', 'postgres', 'mysql'];
export const THEMES = {
    loopo: 'Loopo (indigo)',
    ocean: 'Ocean (blue)',
    forest: 'Forest (green)',
    grape: 'Grape (purple)',
    mono: 'Mono (black and white)',
};

export const DEFAULTS = { template: 'dashboard', databases: ['sqlite'], theme: 'loopo' };

const USAGE = `Usage: npm create laravel-go-svelte@latest [directory] -- [options]

Options:
  -t, --template <name>   ${Object.keys(TEMPLATES).join(' | ')} (default: dashboard)
  -d, --db <list>         comma list of ${Object.keys(DATABASES).join(', ')} (default: sqlite)
      --theme <name>      ${Object.keys(THEMES).join(' | ')} (default: loopo)
  -y, --yes               accept defaults for anything not given, no questions
      --no-install        skip npm install, go mod tidy, key:generate and migrate
      --print-prompt      print the copy-paste prompt for AI agents and exit
      --source <dir>      use a local checkout as the template (maintainers)
  -h, --help              show this help

Examples:
  npm create laravel-go-svelte@latest my-saas
  npx create-laravel-go-svelte my-api --template api --db postgres,redis --yes
  npx create-laravel-go-svelte my-app -t barebone -d mysql,mongo --theme forest -y`;

export function usage() {
    return USAGE;
}

export function parseCli(argv) {
    const { values, positionals } = parseArgs({
        args: argv,
        allowPositionals: true,
        options: {
            template: { type: 'string', short: 't' },
            db: { type: 'string', short: 'd' },
            theme: { type: 'string' },
            yes: { type: 'boolean', short: 'y', default: false },
            install: { type: 'boolean', default: true },
            'no-install': { type: 'boolean', default: false },
            'print-prompt': { type: 'boolean', default: false },
            source: { type: 'string' },
            help: { type: 'boolean', short: 'h', default: false },
        },
    });
    if (positionals.length > 1) throw new Error(`Expected one directory, got: ${positionals.join(' ')}`);

    return {
        directory: positionals[0],
        template: values.template,
        databases: values.db === undefined ? undefined : splitList(values.db),
        theme: values.theme,
        yes: values.yes,
        install: values.install && !values['no-install'],
        printPrompt: values['print-prompt'],
        source: values.source,
        help: values.help,
    };
}

function splitList(value) {
    return value
        .split(/[\s,]+/)
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean)
        .map((item) => ({ pg: 'postgres', postgresql: 'postgres', mariadb: 'mysql', mongodb: 'mongo' })[item] ?? item);
}

// normalize checks choices and fills in what the rest of the installer needs.
export function normalize(choices) {
    const template = choices.template ?? DEFAULTS.template;
    if (!(template in TEMPLATES)) throw new Error(`Unknown template "${template}". Pick ${Object.keys(TEMPLATES).join(', ')}.`);

    const theme = choices.theme ?? DEFAULTS.theme;
    if (!(theme in THEMES)) throw new Error(`Unknown theme "${theme}". Pick ${Object.keys(THEMES).join(', ')}.`);

    const picked = [...new Set(choices.databases ?? DEFAULTS.databases)];
    for (const db of picked) {
        if (!(db in DATABASES)) throw new Error(`Unknown database "${db}". Pick from ${Object.keys(DATABASES).join(', ')}.`);
    }
    const notes = [];
    // Users, sessions, cache and queues live in SQL, so one SQL database is required.
    if (!picked.some((db) => SQL_DATABASES.includes(db))) {
        picked.unshift('sqlite');
        notes.push('Added SQLite: users, sessions and migrations need one SQL database.');
    }
    const databases = Object.keys(DATABASES).filter((db) => picked.includes(db));

    return { template, theme, databases, primary: databases.find((db) => SQL_DATABASES.includes(db)), notes };
}

export function flagsFor({ template, databases }) {
    const flags = {
        dashboard: template === 'dashboard',
        barebone: template === 'barebone',
        api: template === 'api',
        ui: template !== 'api',
    };
    for (const db of Object.keys(DATABASES)) flags[db] = databases.includes(db);
    return flags;
}
