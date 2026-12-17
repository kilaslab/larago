import { DATABASES, DEFAULTS, FEATURES, FRONTENDS, INERTIA_TEMPLATES, PACKAGE_MANAGERS, RENDERINGS, TEMPLATES, TESTING, THEMES } from './options.js';
import { commandsFor } from './pm.js';

// commandFor is the non-interactive command for opts, run through the picked
// package manager's runner (npx, pnpm dlx or bunx).
export function commandFor(opts, name) {
    const pm = opts.packageManager ?? 'npm';
    const ui = opts.template !== 'api';
    const inertia = INERTIA_TEMPLATES.includes(opts.template);
    const parts = [`${commandsFor(ui ? pm : 'npm').exec} create-larago@latest`, name, `--template ${opts.template}`, `--db ${opts.databases.join(',')}`];
    if (inertia && opts.frontend === 'react') parts.push('--frontend react');
    if (inertia && opts.rendering === 'csr') parts.push('--rendering csr');
    if (ui) parts.push(`--theme ${opts.theme}`);
    if (inertia && opts.features?.length) parts.push(`--features ${opts.features.join(',')}`);
    const testing = opts.testing ?? DEFAULTS.testing;
    if (inertia && testing.join(',') !== DEFAULTS.testing.join(',')) parts.push(`--testing ${testing.join(',') || 'none'}`);
    if (ui && pm !== 'npm') parts.push(`--pm ${pm}`);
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
              'Ask me these eight questions first, one message, with the defaults marked:',
              `1. Template: ${Object.entries(TEMPLATES).map(([k, v]) => `${k} (${v.split(': ')[1]})`).join('; ')}. Default dashboard.`,
              `2. Frontend for dashboard and barebone: ${Object.entries(FRONTENDS).map(([k, v]) => `${k} (${v})`).join('; ')}. Default svelte.`,
              `3. Rendering for dashboard and barebone: ${Object.entries(RENDERINGS).map(([k, v]) => `${k} (${v.split(': ')[1]})`).join('; ')}. Default ssr.`,
              `4. Databases, any mix: ${Object.keys(DATABASES).join(', ')}. Default sqlite. One SQL database is required.`,
              `5. Colour preset for the UI: ${Object.keys(THEMES).join(', ')}. Default loopo.`,
              `6. Account features for dashboard and barebone, any mix or none: ${Object.entries(FEATURES).map(([k, v]) => `${k} (${v.split(': ')[1]})`).join('; ')}. Default none.`,
              `7. Testing for dashboard and barebone, any mix or none: ${Object.entries(TESTING).map(([k, v]) => `${k} (${v.split(': ')[1]})`).join('; ')}. Default both.`,
              `8. Package manager for the UI: ${Object.keys(PACKAGE_MANAGERS).join(', ')}. Default: the one this project or machine already uses, else npm.`,
              '',
              'Then run, with my answers (skip --frontend, --rendering, --features and --testing for the views template, and those plus --theme and --pm for the api template; --features none and --testing none are fine):',
              '',
              '    npx create-larago@latest <folder> --template <template> --frontend <frontend> --rendering <rendering> --db <list> --theme <theme> --features <list> --testing <list> --pm <package manager> --yes',
          ].join('\n');

    return `Set up a new SaaS project from the larago starter (Laravel for Go with Inertia and Svelte 5 or React 19, server-side rendered or client-only, or with plain Go html/template views).

${install}

After it finishes:
1. Read AGENTS.md and the skills in .agents/skills/ before writing code. Use the installed framework docs, never guess Laravel for Go APIs from PHP Laravel.
2. If compose.yaml exists, start it with docker compose up -d.
3. Make sure .env exists, then run go run . migrate --seed and go test ./....
4. If there is a package.json, run ${checkStep(opts)}.
5. Tell me how to start the dev server and what you changed. Do not deploy or publish anything.`;
}

function checkStep(opts) {
    if (!opts) return 'the check script if there is one and the build script, with the package manager I picked (for example pnpm run check, pnpm run build)';
    const { run } = commandsFor(opts.packageManager ?? 'npm');
    // The views template has no type checker, only the Vite build.
    if (!INERTIA_TEMPLATES.includes(opts.template)) return `${run} build`;
    return `${run} check and ${run} build`;
}
