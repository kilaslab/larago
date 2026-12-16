// Choices and their rules. No Node imports here: the website's configurator
// runs this file in the browser.

import { PACKAGE_MANAGERS } from './pm.js';

export { PACKAGE_MANAGERS };

export const TEMPLATES = {
    dashboard: 'Dashboard: auth, Loopo analytics dashboard, users, access levels and sidebar menus',
    barebone: 'Barebone: auth and an empty Loopo app shell',
    api: 'API only: Go backend with bearer token auth, no frontend',
};
export const FRONTENDS = {
    svelte: 'Svelte 5 with shadcn-svelte',
    react: 'React 19 with shadcn/ui, react-hook-form and zod',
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

export const DEFAULTS = { template: 'dashboard', frontend: 'svelte', databases: ['sqlite'], theme: 'loopo', packageManager: 'npm' };

// normalize checks choices and fills in what the rest of the installer needs.
export function normalize(choices) {
    const template = choices.template ?? DEFAULTS.template;
    if (!(template in TEMPLATES)) throw new Error(`Unknown template "${template}". Pick ${Object.keys(TEMPLATES).join(', ')}.`);

    const frontend = choices.frontend ?? DEFAULTS.frontend;
    if (!(frontend in FRONTENDS)) throw new Error(`Unknown frontend "${frontend}". Pick ${Object.keys(FRONTENDS).join(', ')}.`);

    const theme = choices.theme ?? DEFAULTS.theme;
    if (!(theme in THEMES)) throw new Error(`Unknown theme "${theme}". Pick ${Object.keys(THEMES).join(', ')}.`);

    const packageManager = choices.packageManager ?? DEFAULTS.packageManager;
    if (!(packageManager in PACKAGE_MANAGERS)) {
        throw new Error(`Unknown package manager "${packageManager}". Pick ${Object.keys(PACKAGE_MANAGERS).join(', ')}.`);
    }

    const picked = [...new Set(choices.databases ?? DEFAULTS.databases)];
    for (const db of picked) {
        if (!(db in DATABASES)) throw new Error(`Unknown database "${db}". Pick from ${Object.keys(DATABASES).join(', ')}.`);
    }
    const notes = [];
    if (template === 'api' && choices.frontend && choices.frontend !== DEFAULTS.frontend) {
        notes.push(`Ignored --frontend ${choices.frontend}: the api template has no frontend.`);
    }
    // Users, sessions, cache and queues live in SQL, so one SQL database is required.
    if (!picked.some((db) => SQL_DATABASES.includes(db))) {
        picked.unshift('sqlite');
        notes.push('Added SQLite: users, sessions and migrations need one SQL database.');
    }
    const databases = Object.keys(DATABASES).filter((db) => picked.includes(db));

    return { template, frontend: template === 'api' ? null : frontend, theme, packageManager, databases, primary: databases.find((db) => SQL_DATABASES.includes(db)), notes };
}

export function flagsFor({ template, frontend, databases }) {
    const ui = template !== 'api';
    const flags = {
        dashboard: template === 'dashboard',
        barebone: template === 'barebone',
        api: template === 'api',
        ui,
        svelte: ui && frontend !== 'react',
        react: ui && frontend === 'react',
    };
    for (const db of Object.keys(DATABASES)) flags[db] = databases.includes(db);
    return flags;
}
