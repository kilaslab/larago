import { parseArgs } from 'node:util';

import { DATABASES, FEATURES, FRONTENDS, PACKAGE_MANAGERS, RENDERINGS, TEMPLATES, TESTING, THEMES } from './options.js';

const USAGE = `Run it with no options for the interactive setup. Options skip those questions,
and --yes or --json skips them all (for CI and AI agents).

Usage: npm create larago@latest [directory] -- [options]
       pnpm create larago [directory] [options]
       bun create larago [directory] [options]

Options:
  -t, --template <name>   ${Object.keys(TEMPLATES).join(' | ')} (default: dashboard)
  -f, --frontend <name>   ${Object.keys(FRONTENDS).join(' | ')} (default: svelte; ignored for api and views)
  -r, --rendering <name>  ${Object.keys(RENDERINGS).join(' | ')} (default: ssr; ignored for api and views)
  -d, --db <list>         comma list of ${Object.keys(DATABASES).join(', ')} (default: sqlite)
      --features <list>   comma list of ${Object.keys(FEATURES).join(', ')}, or none (default: none; ignored for api and views)
      --testing <list>    comma list of ${Object.keys(TESTING).join(', ')}, or none (default: both; ignored for api and views)
      --theme <name>      ${Object.keys(THEMES).join(' | ')} (default: loopo)
      --pm <name>         ${Object.keys(PACKAGE_MANAGERS).join(' | ')} (default: the one running this command)
  -y, --yes               accept defaults for anything not given, no questions
      --no-install        skip the package install, go mod tidy, key:generate and migrate
      --no-git            skip git init and the first commit (skipped anyway inside a repository)
      --dry-run           show what would be created and the next steps, write nothing
      --json              print a JSON summary on stdout (implies no questions; logs go to stderr)
      --print-prompt      print the copy-paste prompt for AI agents and exit
      --source <dir>      use a local checkout as the template (maintainers)
  -h, --help              show this help

Examples:
  npm create larago@latest my-saas
  pnpm create larago my-saas --template barebone --db postgres,redis
  npm create larago@latest my-saas -- --frontend react --db postgres --features verification
  npm create larago@latest my-saas -- --rendering csr   (one Go binary, no Node at runtime)
  npm create larago@latest my-site -- --template views   (Go templates and Tailwind, no JS framework)
  bun create larago my-api --template api --db postgres,redis --yes   (long options only)
  npx create-larago my-app -t barebone -d mysql,mongo --theme forest --pm pnpm -y
  npx create-larago my-app -t api -d postgres --dry-run --json`;

export function usage() {
    return USAGE;
}

export function parseCli(argv) {
    const { values, positionals } = parseArgs({
        args: argv,
        allowPositionals: true,
        options: {
            template: { type: 'string', short: 't' },
            frontend: { type: 'string', short: 'f' },
            rendering: { type: 'string', short: 'r' },
            db: { type: 'string', short: 'd' },
            features: { type: 'string' },
            testing: { type: 'string' },
            theme: { type: 'string' },
            pm: { type: 'string' },
            'package-manager': { type: 'string' },
            yes: { type: 'boolean', short: 'y', default: false },
            install: { type: 'boolean', default: true },
            'no-install': { type: 'boolean', default: false },
            git: { type: 'boolean' },
            'no-git': { type: 'boolean', default: false },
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
        frontend: values.frontend?.trim().toLowerCase(),
        rendering: values.rendering?.trim().toLowerCase(),
        databases: values.db === undefined ? undefined : splitList(values.db),
        features: values.features === undefined ? undefined : splitFeatures(values.features),
        testing: values.testing === undefined ? undefined : splitFeatures(values.testing),
        theme: values.theme,
        packageManager: (values.pm ?? values['package-manager'])?.trim().toLowerCase(),
        yes: values.yes,
        install: values.install && !values['no-install'],
        installGiven: argv.some((arg) => arg === '--install' || arg === '--no-install'),
        git: values['no-git'] ? false : values.git,
        dryRun: values['dry-run'],
        json: values.json,
        printPrompt: values['print-prompt'],
        source: values.source,
        help: values.help,
    };
}

// splitFeatures reads --features and --testing; "none" (or an empty list) picks none.
function splitFeatures(value) {
    const items = value
        .split(/[\s,]+/)
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);
    return items.length === 1 && items[0] === 'none' ? [] : items;
}

function splitList(value) {
    return value
        .split(/[\s,]+/)
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean)
        .map((item) => ({ pg: 'postgres', postgresql: 'postgres', mariadb: 'mysql', mongodb: 'mongo' })[item] ?? item);
}

