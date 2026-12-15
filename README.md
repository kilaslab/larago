<div align="center">

# laravel-go-svelte

**A SaaS starter that compiles to one Go binary.**<br />
Laravel for Go on the server, Inertia and Svelte 5 in the browser, the Loopo dashboard on top.<br />
Pick what you need in one command, and skip the rest.

[![CI](https://github.com/underworld14/laravel-go-svelte/actions/workflows/ci.yml/badge.svg)](https://github.com/underworld14/laravel-go-svelte/actions/workflows/ci.yml)
[![CLI](https://github.com/underworld14/laravel-go-svelte/actions/workflows/cli.yml/badge.svg)](https://github.com/underworld14/laravel-go-svelte/actions/workflows/cli.yml)
[![Laravel for Go](https://img.shields.io/badge/Laravel%20for%20Go-v0.3.0-FF2D20?logo=laravel&logoColor=white)](https://go.laravel.com)
[![Go](https://img.shields.io/badge/Go-1.27-00ADD8?logo=go&logoColor=white)](https://go.dev)
[![Svelte](https://img.shields.io/badge/Svelte-5-FF3E00?logo=svelte&logoColor=white)](https://svelte.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE.md)

</div>

```bash
npm create laravel-go-svelte@latest my-saas   # or: pnpm create laravel-go-svelte · bun create laravel-go-svelte
```

<!-- Screenshot: save docs/images/dashboard.png, then replace this comment with
![The Loopo dashboard](docs/images/dashboard.png) -->

## Why

Starting a SaaS from a big boilerplate means deleting what you do not need, and your coding agent pays for every file it reads on the way. This starter asks five questions and copies only the answers:

| Question | Choices |
| :--- | :--- |
| **Template** | `dashboard`: auth, analytics dashboard, users, access levels, sidebar menus · `barebone`: auth and an empty app shell · `api`: Go only, bearer tokens |
| **Databases** | any mix of SQLite, PostgreSQL, MySQL/MariaDB, MongoDB and Redis |
| **Colour preset** | `loopo` (orange), `ocean`, `forest`, `grape`, `mono` |
| **Package manager** | `npm`, `pnpm` or `bun`, picked up from the command you ran |
| **Lint and format** | ESLint + Prettier (recommended, full `.svelte` support), Biome, or Oxlint + Prettier |

Every combination is generated, built and tested in CI against real PostgreSQL, MySQL, MongoDB and Redis servers.

## Features

- **One binary.** `go build` embeds the views, the schema and the Vite build. Copy it and a `.env` to a server and run it.
- **Loopo dashboard.** KPI cards, line, bar and donut charts, a cohort heatmap and tables from [Loopo](https://github.com/jubayer910/Loopo), ported to Svelte 5. Plain SVG, no chart library.
- **Auth, both ways.** Session login, register, password reset and change for the web, plus bearer tokens at `/api/login` for mobile apps and CLIs.
- **Admin panel.** Users, access levels and a database-driven sidebar you can reorder by drag and drop, each menu limited to the levels you choose.
- **Any database mix.** The installer compiles in only the drivers you pick and writes `.env.example` and `compose.yaml` for them.
- **Made for agents.** `AGENTS.md` and version-matched skills in `.agents/skills/` describe exactly the template you picked. `npx create-laravel-go-svelte --print-prompt` gives you a prompt for Claude Code, Codex, Cursor or Gemini CLI.

## Quick start

You need Go 1.27+ and Node.js 22+ (Go only for the `api` template). pnpm 10+ and Bun 1.2+ work too: the project's scripts, docs, Dockerfile and CI follow the one you use.

```bash
npm create laravel-go-svelte@latest my-saas
cd my-saas
docker compose up -d        # only if you picked a database server
go run . migrate --seed     # the installer already did this on SQLite
npm run dev                 # or: pnpm run dev, bun run dev
```

Open http://localhost:8000 and sign in as `test@example.com` with the password `password`.

Skip the questions with flags:

```bash
npx create-laravel-go-svelte my-saas --template dashboard --db postgres,redis --theme ocean --yes
npx create-laravel-go-svelte my-api  --template api --db mysql,mongo --yes
pnpm dlx create-laravel-go-svelte my-app --template barebone --db sqlite --pm pnpm --yes
```

All options are in the [installer docs](site/src/content/docs/docs/cli.md).

### With an AI agent

```bash
npx create-laravel-go-svelte --print-prompt
```

Paste the output into your agent. It asks for your choices, runs the installer, then checks that the tests and the build pass. Agents that run commands themselves can add `--json` to get the next steps and verify commands as JSON, and `--dry-run` previews a setup without writing files.

## Tech stack

| Layer | Technology |
| :--- | :--- |
| Backend | [Laravel for Go](https://go.laravel.com) v0.3.0, Go 1.27 |
| Frontend | [Svelte 5](https://svelte.dev) runes, [Inertia v3](https://inertiajs.com), TypeScript, [Vite 8](https://vite.dev) |
| UI | [Loopo](https://github.com/jubayer910/Loopo) tokens and components, [shadcn-svelte](https://shadcn-svelte.com) on [Bits UI](https://bits-ui.com), [Tailwind CSS v4](https://tailwindcss.com), [Lucide](https://lucide.dev), Geist |
| Data | SQLite (pure Go), PostgreSQL, MySQL/MariaDB, MongoDB, Redis |
| Tests | Go feature tests, `svelte-check`, Node tests and a preset smoke matrix for the installer |

## Commands

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Go server with reload, queue worker and Vite together |
| `npm run build` | Builds the frontend into `public/build` |
| `CGO_ENABLED=0 go build -o app .` | Builds the single binary (after `npm run build`) |
| `go test ./...` | Runs the Go tests |
| `npm run check` | `svelte-check`, ESLint and Prettier |
| `go run . <command>` | App commands: `migrate`, `db:seed`, `route:list`, `queue:work` |
| `docker build -t my-app .` | Builds an Alpine image with the binary only |

## Docs

- [Getting started](site/src/content/docs/docs/getting-started.mdx) and [installation guide](docs/installation.md)
- [Templates](site/src/content/docs/docs/templates.md), [databases](docs/database.md), [theming and components](site/src/content/docs/docs/theming.md)
- [API auth](site/src/content/docs/docs/api-auth.md), [deployment](site/src/content/docs/docs/deployment.md)
- [Using it with AI agents](site/src/content/docs/docs/ai-agents.md)

The docs site and landing page live in [`site/`](site) (Astro Starlight): `cd site && npm install && npm run dev`.

## Contributing

Issues and pull requests are welcome. The repository is the full app with every option on; `@lgs` comments in the code tell the installer what to drop for each choice. [The contributing guide](site/src/content/docs/docs/contributing.md) explains the markers and the checks:

```bash
go vet ./... && go test ./...
npm run check && npm run build
cd cli && npm test && node test/smoke.js api-sqlite
```

## Credits

- Dashboard design, tokens and components ported to Svelte from [Loopo](https://github.com/jubayer910/Loopo) by [Ingot UI](https://ingotui.com/systems/loopo) (MIT). Thanks to [@jubayer6910](https://x.com/jubayer6910) for open-sourcing it. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Based on [laravel-go-react-starter-kit](https://github.com/rahmatrdn/laravel-go-react-starter-kit) by [rahmatrdn](https://github.com/rahmatrdn).
- Built on [Laravel for Go](https://go.laravel.com), with components from [shadcn-svelte](https://shadcn-svelte.com).

Released under the [MIT license](LICENSE.md).
