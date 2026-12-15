# create-laravel-go-svelte

Start a SaaS on [Laravel for Go](https://go.laravel.com) + Inertia + Svelte 5 in one command, and get only the parts you picked.

```bash
npm create laravel-go-svelte@latest my-saas
pnpm create laravel-go-svelte my-saas
bun create laravel-go-svelte my-saas
```

The installer asks five questions:

| Question | Choices |
| --- | --- |
| Template | `dashboard` (auth, Loopo analytics dashboard, users, access levels, sidebar menus), `barebone` (auth and an empty app shell), `api` (Go only, bearer token auth) |
| Databases | any mix of `sqlite`, `postgres`, `mysql`, `mongo`, `redis`. One SQL database is required. |
| Colour preset | `loopo`, `ocean`, `forest`, `grape`, `mono` |
| Package manager | `npm`, `pnpm`, `bun`. The default is the one that ran the installer; `--pm` overrides it. |
| Lint and format | `--lint eslint` (ESLint + Prettier, default and recommended), `biome`, or `oxc` (Oxlint + Prettier). |

Skip the questions with flags:

```bash
npx create-laravel-go-svelte my-api --template api --db postgres,redis --yes
npx create-laravel-go-svelte my-app -t barebone -d mysql,mongo --theme forest --pm bun -y --no-install
```

Then it runs `go mod tidy`, installs the packages, `key:generate` and, on SQLite, `migrate --seed`. Pass `--no-install` to skip those, or `--dry-run` to see what it would create without writing anything. `--json` prints the result (options, next steps, sign-in and verify commands) as JSON for scripts and agents. With pnpm or Bun, the template's `package-lock.json` becomes `pnpm-lock.yaml` or `bun.lock` with the same versions.

## For AI agents

```bash
npx create-laravel-go-svelte --print-prompt
```

prints a prompt to paste into Claude Code, Codex, Cursor or Gemini CLI. The agent asks for your choices, runs the installer, and checks that the tests and the build pass. Add flags to print a prompt for one exact setup.

## Credits

The dashboard design and components are ported from [Loopo](https://github.com/jubayer910/Loopo) by [Ingot UI](https://ingotui.com/systems/loopo), MIT licensed.
