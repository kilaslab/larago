import { parseArgs } from 'node:util';

import { DATABASES, LINTERS, PACKAGE_MANAGERS, TEMPLATES, THEMES } from './options.js';

const USAGE = `Usage: npm create laravel-go-svelte@latest [directory] -- [options]
       pnpm create laravel-go-svelte [directory] [options]
       bun create laravel-go-svelte [directory] [options]

Options:
  -t, --template <name>   ${Object.keys(TEMPLATES).join(' | ')} (default: dashboard)
  -d, --db <list>         comma list of ${Object.keys(DATABASES).join(', ')} (default: sqlite)
      --theme <name>      ${Object.keys(THEMES).join(' | ')} (default: loopo)
      --pm <name>         ${Object.keys(PACKAGE_MANAGERS).join(' | ')} (default: the one running this command)
      --lint <name>       ${Object.keys(LINTERS).join(' | ')} (default: eslint, i.e. ESLint + Prettier)
  -y, --yes               accept defaults for anything not given, no questions
      --no-install        skip the package install, go mod tidy, key:generate and migrate
      --dry-run           show what would be created and the next steps, write nothing
      --json              print a JSON summary on stdout (implies no questions; logs go to stderr)
      --print-prompt      print the copy-paste prompt for AI agents and exit
      --source <dir>      use a local checkout as the template (maintainers)
  -h, --help              show this help

Examples:
  npm create laravel-go-svelte@latest my-saas
  pnpm create laravel-go-svelte my-saas --template barebone --db postgres,redis
  bunx create-laravel-go-svelte my-api --template api --db postgres,redis --yes
  npx create-laravel-go-svelte my-app -t barebone -d mysql,mongo --theme forest --pm pnpm -y
  npx create-laravel-go-svelte my-app --lint biome -y
  npx create-laravel-go-svelte my-app -t api -d postgres --dry-run --json`;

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
            pm: { type: 'string' },
            'package-manager': { type: 'string' },
            lint: { type: 'string' },
            yes: { type: 'boolean', short: 'y', default: false },
            install: { type: 'boolean', default: true },
            'no-install': { type: 'boolean', default: false },
            'dry-run': { type: 'boolean', default: false },
            json: { type: 'boolean', default: false },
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
        packageManager: (values.pm ?? values['package-manager'])?.trim().toLowerCase(),
        lint: values.lint?.trim().toLowerCase(),
        yes: values.yes,
        install: values.install && !values['no-install'],
        dryRun: values['dry-run'],
        json: values.json,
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

