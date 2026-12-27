# create-larago

Start a SaaS on [Laravel for Go](https://go.laravel.com) + Inertia + Svelte 5 or React 19 in one command, and get only the parts you picked.

```bash
npm create larago@latest my-saas
pnpm create larago my-saas
bun create larago my-saas
```

With `bun create`, use the long options (`--template`, `--frontend`, `--db`, `--yes`): Bun takes `-t`, `-d` and `-y` for itself. `bunx create-larago` accepts both.

Run it with no options and a wizard asks seven questions, with the defaults selected:

| Question | Choices |
| --- | --- |
| Template | `dashboard` (auth, Loopo analytics dashboard, users, access levels, sidebar menus), `barebone` (auth and an empty app shell), `api` (Go only, bearer token auth) |
| Frontend | `svelte` (Svelte 5 + shadcn-svelte, default) or `react` (React 19 + shadcn/ui, react-hook-form and zod). Not asked for `api`. |
| Databases | any mix of `sqlite`, `postgres`, `mysql`, `mongo`, `redis`. One SQL database is required. |
| Colour preset | `loopo`, `ocean`, `forest`, `grape`, `mono` |
| Features | `verification` (email verification), `two-factor` (two-factor authentication), `api-tokens` (API tokens page), `terms` (Terms of Service and Privacy Policy pages), `ai` (AI assistant chat, free models through OpenRouter), or none (the default). Every UI project has the profile page; `--features` adds to it. Not asked for `api`. |
| Testing | `vitest` (unit and component tests), `playwright` (end-to-end tests in Chromium), both (the default) or `none`. Not asked for `api`. |
| Package manager | `npm`, `pnpm`, `bun`. The default is the one that ran the installer; `--pm` overrides it. |

Then it asks whether to install dependencies and make a git repository, and shows a summary where you create the project, change an answer or cancel.

For CI and AI agents, skip the wizard with flags (`--yes` takes the defaults for anything not given):

```bash
npx create-larago my-api --template api --db postgres,redis --yes
npx create-larago my-app -t barebone -d mysql,mongo --theme forest --pm bun -y --no-install
npx create-larago my-app --frontend react --db postgres --features verification --yes
```

Then it runs `go mod tidy`, installs the packages, `key:generate` and, on SQLite, `migrate --seed`, and makes the first git commit (not inside an existing repository). Pass `--no-install` or `--no-git` to skip those, or `--dry-run` to see what it would create without writing anything. `--json` prints the result (options, next steps, sign-in and verify commands) as JSON for scripts and agents. With pnpm or Bun, the template's `package-lock.json` becomes `pnpm-lock.yaml` or `bun.lock` with the same versions.

## For AI agents

```bash
npx create-larago --print-prompt
```

prints a prompt to paste into Claude Code, Codex, Cursor or Gemini CLI. The agent asks for your choices, runs the installer, and checks that the tests and the build pass. Add flags to print a prompt for one exact setup.

## Credits

The dashboard design and components are ported from [Loopo](https://github.com/jubayer910/Loopo) by [Ingot UI](https://ingotui.com/systems/loopo), MIT licensed.
