import { DEFAULT_LINTER } from './lint.js';
import { DATABASES, LINTERS, PACKAGE_MANAGERS, TEMPLATES, THEMES } from './options.js';
import { commandsFor } from './pm.js';

// commandFor is the non-interactive command for opts, run through the picked
// package manager's runner (npx, pnpm dlx or bunx).
export function commandFor(opts, name) {
    const pm = opts.packageManager ?? 'npm';
    const ui = opts.template !== 'api';
    const parts = [`${commandsFor(ui ? pm : 'npm').exec} create-laravel-go-svelte@latest`, name, `--template ${opts.template}`, `--db ${opts.databases.join(',')}`];
    if (ui) parts.push(`--theme ${opts.theme}`);
    if (ui && pm !== 'npm') parts.push(`--pm ${pm}`);
    if (ui && opts.lint && opts.lint !== DEFAULT_LINTER) parts.push(`--lint ${opts.lint}`);
    parts.push('--yes');
    return parts.join(' ');
}

// agentPrompt is text to paste into any coding agent (Claude Code, Codex,
// Cursor, Copilot, Gemini CLI). With opts it installs that exact setup;
// without, the agent asks the person first.
export function agentPrompt(opts, name = 'my-saas') {
    const install = opts
        ? `Run this command, then open the new folder (add --json to get the remaining steps as JSON):\n\n    ${commandFor(opts, name)}`
        : [
              'Ask me these five questions first, one message, with the defaults marked:',
              `1. Template: ${Object.entries(TEMPLATES).map(([k, v]) => `${k} (${v.split(': ')[1]})`).join('; ')}. Default dashboard.`,
              `2. Databases, any mix: ${Object.keys(DATABASES).join(', ')}. Default sqlite. One SQL database is required.`,
              `3. Colour preset for the UI: ${Object.keys(THEMES).join(', ')}. Default loopo.`,
              `4. Package manager for the UI: ${Object.keys(PACKAGE_MANAGERS).join(', ')}. Default: the one this project or machine already uses, else npm.`,
              `5. Lint and format for the UI: ${Object.entries(LINTERS).map(([k, v]) => `${k} (${v})`).join('; ')}. Default eslint.`,
              '',
              'Then run, with my answers (skip --theme, --pm and --lint for the api template):',
              '',
              '    npx create-laravel-go-svelte@latest <folder> --template <template> --db <list> --theme <theme> --pm <package manager> --lint <linter> --yes',
          ].join('\n');

    return `Set up a new SaaS project from the laravel-go-svelte starter (Laravel for Go + Inertia + Svelte 5, one Go binary).

${install}

After it finishes:
1. Read AGENTS.md and the skills in .agents/skills/ before writing code. Use the installed framework docs, never guess Laravel for Go APIs from PHP Laravel.
2. If compose.yaml exists, start it with docker compose up -d.
3. Make sure .env exists, then run go run . migrate --seed and go test ./....
4. If there is a package.json, run ${checkStep(opts)}.
5. Tell me how to start the dev server and what you changed. Do not deploy or publish anything.`;
}

function checkStep(opts) {
    if (!opts) return 'the check and build scripts with the package manager I picked (for example pnpm run check, pnpm run build)';
    const { run } = commandsFor(opts.packageManager ?? 'npm');
    return `${run} check and ${run} build`;
}
