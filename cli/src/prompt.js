import { DATABASES, TEMPLATES, THEMES } from './options.js';

export function commandFor(opts, name) {
    const parts = ['npx create-laravel-go-svelte@latest', name, `--template ${opts.template}`, `--db ${opts.databases.join(',')}`];
    if (opts.template !== 'api') parts.push(`--theme ${opts.theme}`);
    parts.push('--yes');
    return parts.join(' ');
}

// agentPrompt is text to paste into any coding agent (Claude Code, Codex,
// Cursor, Copilot, Gemini CLI). With opts it installs that exact setup;
// without, the agent asks the person first.
export function agentPrompt(opts, name = 'my-saas') {
    const install = opts
        ? `Run this command, then open the new folder:\n\n    ${commandFor(opts, name)}`
        : [
              'Ask me these three questions first, one message, with the defaults marked:',
              `1. Template: ${Object.entries(TEMPLATES).map(([k, v]) => `${k} (${v.split(': ')[1]})`).join('; ')}. Default dashboard.`,
              `2. Databases, any mix: ${Object.keys(DATABASES).join(', ')}. Default sqlite. One SQL database is required.`,
              `3. Colour preset for the UI: ${Object.keys(THEMES).join(', ')}. Default loopo.`,
              '',
              'Then run, with my answers:',
              '',
              '    npx create-laravel-go-svelte@latest <folder> --template <template> --db <list> --theme <theme> --yes',
          ].join('\n');

    return `Set up a new SaaS project from the laravel-go-svelte starter (Laravel for Go + Inertia + Svelte 5, one Go binary).

${install}

After it finishes:
1. Read AGENTS.md and the skills in .agents/skills/ before writing code. Use the installed framework docs, never guess Laravel for Go APIs from PHP Laravel.
2. If compose.yaml exists, start it with docker compose up -d.
3. Make sure .env exists, then run go run . migrate --seed and go test ./....
4. If there is a package.json, run npm run check and npm run build.
5. Tell me how to start the dev server and what you changed. Do not deploy or publish anything.`;
}
