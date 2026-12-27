// Choices and their rules. No Node imports here: the website's configurator
// runs this file in the browser.

import { PACKAGE_MANAGERS } from './pm.js';

export { PACKAGE_MANAGERS };

export const TEMPLATES = {
    dashboard: 'Dashboard: auth, Loopo analytics dashboard, users, access levels and sidebar menus',
    barebone: 'Barebone: auth and an empty Loopo app shell',
    views: 'Views: auth and an app shell as Go html/template views with Tailwind CSS, no JavaScript framework',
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

// The templates that render Inertia pages with Svelte or React.
export const INERTIA_TEMPLATES = ['dashboard', 'barebone'];

// Optional features for the dashboard and barebone templates. Each
// key is also a template marker flag (// @lgs-if verification), so a new
// feature is one entry here plus its marked code. The profile page is always
// part of the UI templates.
export const FEATURES = {
    verification: 'Email verification: new and changed email addresses must be confirmed',
    'two-factor': 'Two-factor authentication: sign-ins also ask for a code from an authenticator app',
    'api-tokens': 'API tokens page: users make tokens with permissions for your API',
    terms: 'Terms and privacy: sign-up asks users to accept your Terms of Service and Privacy Policy',
    ai: 'AI assistant: a chat page with streaming answers and saved chats, on OpenRouter free models or another provider',
};

// Test tools for the dashboard and barebone templates. Each key is also a
// template marker flag (// @lgs vitest). A tool left out drops its config,
// example tests, npm scripts, packages and CI steps.
export const TESTING = {
    vitest: 'Vitest: unit and component tests with Testing Library in jsdom',
    playwright: 'Playwright: end-to-end tests in Chromium against the Go app',
};

// How Inertia pages first reach the browser in the dashboard and barebone
// templates. Each key is also a template marker flag (// @lgs-if ssr).
export const RENDERINGS = {
    ssr: 'Server-side rendering: the first page load arrives as HTML from a Node SSR server, then hydrates',
    csr: 'Client-side rendering: the browser renders every page; the app stays one Go binary',
};

export const DEFAULTS = { template: 'dashboard', frontend: 'svelte', rendering: 'ssr', databases: ['sqlite'], theme: 'loopo', packageManager: 'npm', features: [], testing: ['vitest', 'playwright'] };

// normalize checks choices and fills in what the rest of the installer needs.
export function normalize(choices) {
    const template = choices.template ?? DEFAULTS.template;
    if (!(template in TEMPLATES)) throw new Error(`Unknown template "${template}". Pick ${Object.keys(TEMPLATES).join(', ')}.`);

    const frontend = choices.frontend ?? DEFAULTS.frontend;
    if (!(frontend in FRONTENDS)) throw new Error(`Unknown frontend "${frontend}". Pick ${Object.keys(FRONTENDS).join(', ')}.`);

    const rendering = choices.rendering ?? DEFAULTS.rendering;
    if (!(rendering in RENDERINGS)) throw new Error(`Unknown rendering "${rendering}". Pick ${Object.keys(RENDERINGS).join(', ')}.`);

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
    const asked = [...new Set(choices.features ?? DEFAULTS.features)];
    if (asked.includes('none') && asked.length > 1) throw new Error('Pick features or none, not both.');
    for (const feature of asked) {
        if (feature !== 'none' && !(feature in FEATURES)) {
            throw new Error(`Unknown feature "${feature}". Pick from ${Object.keys(FEATURES).join(', ')}, or none.`);
        }
    }
    const tools = [...new Set(choices.testing ?? DEFAULTS.testing)];
    if (tools.includes('none') && tools.length > 1) throw new Error('Pick testing tools or none, not both.');
    for (const tool of tools) {
        if (tool !== 'none' && !(tool in TESTING)) {
            throw new Error(`Unknown testing tool "${tool}". Pick from ${Object.keys(TESTING).join(', ')}, or none.`);
        }
    }

    const notes = [];
    const inertia = INERTIA_TEMPLATES.includes(template);
    // Why a template takes no Svelte or React choices.
    const without = template === 'api' ? 'the api template has no frontend' : 'the views template renders Go views, not Svelte or React';
    if (!inertia && choices.frontend && choices.frontend !== DEFAULTS.frontend) {
        notes.push(`Ignored --frontend ${choices.frontend}: ${without}.`);
    }
    if (!inertia && choices.rendering && choices.rendering !== DEFAULTS.rendering) {
        notes.push(`Ignored --rendering ${choices.rendering}: ${without}.`);
    }
    let features = Object.keys(FEATURES).filter((feature) => asked.includes(feature));
    if (!inertia && features.length) {
        notes.push(`Ignored --features ${features.join(',')}: ${template === 'api' ? 'the api template has no pages for them' : 'the views template has no optional features yet'}.`);
        features = [];
    }
    let testing = Object.keys(TESTING).filter((tool) => tools.includes(tool));
    if (!inertia) {
        if (choices.testing && testing.length) notes.push(`Ignored --testing ${testing.join(',')}: ${without}.`);
        testing = [];
    }
    // Users, sessions, cache and queues live in SQL, so one SQL database is required.
    if (!picked.some((db) => SQL_DATABASES.includes(db))) {
        picked.unshift('sqlite');
        notes.push('Added SQLite: users, sessions and migrations need one SQL database.');
    }
    const databases = Object.keys(DATABASES).filter((db) => picked.includes(db));

    return { template, frontend: inertia ? frontend : null, rendering: inertia ? rendering : null, theme, packageManager, databases, features, testing, primary: databases.find((db) => SQL_DATABASES.includes(db)), notes };
}

export function flagsFor({ template, frontend, rendering = DEFAULTS.rendering, databases, features = [], testing = [] }) {
    // ui: the app has web pages and accounts. inertia: they are Svelte or React pages.
    const ui = template !== 'api';
    const inertia = INERTIA_TEMPLATES.includes(template);
    const flags = {
        dashboard: template === 'dashboard',
        barebone: template === 'barebone',
        views: template === 'views',
        api: template === 'api',
        ui,
        inertia,
        svelte: inertia && frontend !== 'react',
        react: inertia && frontend === 'react',
        ssr: inertia && rendering !== 'csr',
    };
    for (const db of Object.keys(DATABASES)) flags[db] = databases.includes(db);
    for (const feature of Object.keys(FEATURES)) flags[feature] = inertia && features.includes(feature);
    for (const tool of Object.keys(TESTING)) flags[tool] = inertia && testing.includes(tool);
    return flags;
}
