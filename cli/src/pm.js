// Package managers the starter supports, and the commands each one uses.
// No Node imports here: the website's configurator runs this file in the browser.

export const PACKAGE_MANAGERS = {
    npm: 'npm',
    pnpm: 'pnpm',
    bun: 'Bun',
};

const COMMANDS = {
    npm: {
        install: 'npm install',
        ci: 'npm ci',
        run: 'npm run',
        exec: 'npx',
        create: 'npm create laravel-go-svelte@latest',
        lockfile: 'package-lock.json',
    },
    pnpm: {
        install: 'pnpm install',
        ci: 'pnpm install --frozen-lockfile',
        run: 'pnpm run',
        exec: 'pnpm dlx',
        create: 'pnpm create laravel-go-svelte',
        lockfile: 'pnpm-lock.yaml',
    },
    bun: {
        install: 'bun install',
        ci: 'bun install --frozen-lockfile',
        run: 'bun run',
        exec: 'bunx',
        create: 'bun create laravel-go-svelte',
        lockfile: 'bun.lock',
    },
};

export function commandsFor(pm) {
    const commands = COMMANDS[pm];
    if (!commands) throw new Error(`Unknown package manager "${pm}". Pick ${Object.keys(PACKAGE_MANAGERS).join(', ')}.`);
    return commands;
}

// detectPackageManager reads npm_config_user_agent, which npm, pnpm, Yarn and
// Bun set for the create command they run ("pnpm/10.28.0 npm/? node/v22...").
// Anything it does not know falls back to npm.
export function detectPackageManager(userAgent = '') {
    const name = String(userAgent).split('/')[0].trim().toLowerCase();
    return name in COMMANDS ? name : 'npm';
}

// rewriteCommands turns the npm commands in the template's docs and scripts
// into the picked package manager's.
export function rewriteCommands(text, pm) {
    if (pm === 'npm') return text;
    const c = commandsFor(pm);
    return text
        .replace(/\bnpm create laravel-go-svelte@latest\b/g, c.create)
        .replace(/\bnpm run\b/g, c.run)
        .replace(/\bnpm ci\b/g, c.ci)
        .replace(/\bnpm install\b/g, c.install)
        .replace(/\bnpx\b/g, c.exec);
}
