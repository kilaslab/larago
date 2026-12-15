// Choices and their rules. No Node imports here: the website's configurator
// runs this file in the browser.

import { DEFAULT_LINTER, LINTERS } from './lint.js';
import { PACKAGE_MANAGERS } from './pm.js';

export { LINTERS, PACKAGE_MANAGERS };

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
    loopo: 'Loopo (orange)',
    ocean: 'Ocean (blue)',
    forest: 'Forest (green)',
    grape: 'Grape (purple)',
    mono: 'Mono (black and white)',
};

export const DEFAULTS = { template: 'dashboard', databases: ['sqlite'], theme: 'loopo', packageManager: 'npm', lint: DEFAULT_LINTER };

// normalize checks choices and fills in what the rest of the installer needs.
export function normalize(choices) {
    const template = choices.template ?? DEFAULTS.template;
    if (!(template in TEMPLATES)) throw new Error(`Unknown template "${template}". Pick ${Object.keys(TEMPLATES).join(', ')}.`);

    const theme = choices.theme ?? DEFAULTS.theme;
    if (!(theme in THEMES)) throw new Error(`Unknown theme "${theme}". Pick ${Object.keys(THEMES).join(', ')}.`);

    const packageManager = choices.packageManager ?? DEFAULTS.packageManager;
    if (!(packageManager in PACKAGE_MANAGERS)) {
        throw new Error(`Unknown package manager "${packageManager}". Pick ${Object.keys(PACKAGE_MANAGERS).join(', ')}.`);
    }

    const lint = choices.lint ?? DEFAULTS.lint;
    if (!(lint in LINTERS)) throw new Error(`Unknown linter "${lint}". Pick ${Object.keys(LINTERS).join(', ')}.`);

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

    return { template, theme, packageManager, lint, databases, primary: databases.find((db) => SQL_DATABASES.includes(db)), notes };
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
