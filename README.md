<div align="center">

<img src="site/public/brand/larago-burrow.svg" alt="" width="180" />

# larago

**A SaaS starter that compiles to one Go binary.**<br />
Laravel for Go on the server, Inertia with Svelte 5 or React 19 in the browser, the Loopo dashboard on top.<br />
Pick what you need in one command, and skip the rest.

[![CI](https://github.com/kilaslab/larago/actions/workflows/ci.yml/badge.svg)](https://github.com/kilaslab/larago/actions/workflows/ci.yml)
[![CLI](https://github.com/kilaslab/larago/actions/workflows/cli.yml/badge.svg)](https://github.com/kilaslab/larago/actions/workflows/cli.yml)
[![Laravel for Go](https://img.shields.io/badge/Laravel%20for%20Go-v0.7.0-FF2D20?logo=laravel&logoColor=white)](https://go.laravel.com)
[![Go](https://img.shields.io/badge/Go-1.27-00ADD8?logo=go&logoColor=white)](https://go.dev)
[![Svelte](https://img.shields.io/badge/Svelte-5-FF3E00?logo=svelte&logoColor=white)](https://svelte.dev)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE.md)

</div>

```bash
npm create larago@latest my-saas   # or: pnpm create larago · bun create larago
```

![The Loopo analytics dashboard](site/public/screenshots/svelte-dashboard.png)

## Why

Starting a SaaS from a big boilerplate means deleting what you do not need, and your coding agent pays for every file it reads on the way. Run the installer and it walks you through eight questions, then copies only what you picked:

| Question | Choices |
| :--- | :--- |
| **Template** | `dashboard`: auth, analytics dashboard, users, access levels, sidebar menus · `barebone`: auth and an empty app shell · `views`: auth and an app shell as Go `html/template` pages with Tailwind, no JavaScript framework · `api`: Go only, bearer tokens |
| **Frontend** | `svelte` (Svelte 5, shadcn-svelte, zod + Inertia forms, the default) or `react` (React 19, shadcn/ui, react-hook-form + zod) |
| **Rendering** | `ssr` (pages render on the server first, with a small Node server beside the binary, the default) or `csr` (pages render in the browser, production is the Go binary alone) |
| **Databases** | any mix of SQLite, PostgreSQL, MySQL/MariaDB, MongoDB and Redis |
| **Colour preset** | `loopo` (orange), `ocean`, `forest`, `grape`, `mono` |
| **Features** | `verification` (email verification), `two-factor` (two-factor authentication), `api-tokens` (API tokens page with permissions), `terms` (Terms of Service and Privacy Policy pages, accepted at sign-up), `ai` (AI assistant chat, free models through OpenRouter), or none (the default) |
| **Testing** | `vitest` (unit and component tests), `playwright` (end-to-end tests in Chromium), both (the default) or none |
| **Package manager** | `npm`, `pnpm` or `bun`, picked up from the command you ran |

It also asks whether to install dependencies and make the first git commit, and shows a summary to confirm or change before it writes anything.

Every combination is generated, built and tested in CI against real PostgreSQL, MySQL, MongoDB and Redis servers.

## Screenshots

| Light | Dark |
| :---: | :---: |
| ![Dashboard, light](site/public/screenshots/svelte-dashboard.png) | ![Dashboard, dark](site/public/screenshots/svelte-dashboard-dark.png) |
| ![Sign in](site/public/screenshots/svelte-login.png) | ![Users](site/public/screenshots/svelte-users.png) |

Colour presets, picked in the installer:

| Loopo | Ocean | Forest | Grape | Mono |
| :---: | :---: | :---: | :---: | :---: |
| ![Loopo](site/public/screenshots/theme-loopo.png) | ![Ocean](site/public/screenshots/theme-ocean.png) | ![Forest](site/public/screenshots/theme-forest.png) | ![Grape](site/public/screenshots/theme-grape.png) | ![Mono](site/public/screenshots/theme-mono.png) |

Svelte and React render the same pages; the screenshots are retaken in CI by the Screenshots workflow.

## Features

- **One binary.** `go build` embeds the views, the schema and the Vite build. Copy it and a `.env` to a server and run it.
- **Server-side rendering, or not.** Inertia pages render on the server for the first load by default, and fall back to the browser if the Node SSR server is down. Pick `--rendering csr` to skip Node in production.
- **No framework if you want.** The `views` template renders Go `html/template` pages with Tailwind, like Blade in PHP Laravel: sign in, register, password reset, a dashboard and the profile page.
- **Loopo dashboard.** KPI cards, line, bar and donut charts, a cohort heatmap and tables from [Loopo](https://github.com/jubayer910/Loopo), ported to Svelte 5 and React 19. Plain SVG, no chart library.
- **Auth, both ways.** Session login, register and password reset for the web, rate limited, plus bearer tokens at `/api/login` for mobile apps and CLIs.
- **Profile page.** Users update their name, email, profile photo and password, see and sign out their other browser sessions, and delete their account. Email verification, two-factor authentication with an authenticator app, and an API tokens page with permissions are one flag away (`--features verification,two-factor,api-tokens`).
- **AI assistant.** `--features ai` adds a chat page with streaming answers, saved chats and an example tool, built on Laravel for Go's AI SDK. It runs on OpenRouter's free models or another provider.
- **Admin panel.** Users, access levels and a database-driven sidebar you can reorder by drag and drop, each menu limited to the levels you choose.
- **Any database mix.** The installer compiles in only the drivers you pick and writes `.env.example` and `compose.yaml` for them.
- **Made for agents.** `AGENTS.md` and version-matched skills in `.agents/skills/` describe exactly the template you picked. `npx create-larago --print-prompt` gives you a prompt for Claude Code, Codex, Cursor or Gemini CLI.

## Quick start

You need Go 1.27+ and Node.js 22+ (Go only for the `api` template). In production, Node runs only for server-side rendering. pnpm 10+ and Bun 1.2+ work too: the project's scripts, docs, Dockerfile and CI follow the one you use.

```bash
npm create larago@latest my-saas
cd my-saas
docker compose up -d        # only if you picked a database server
go run . migrate --seed     # the installer already did this on SQLite
npm run dev                 # or: pnpm run dev, bun run dev
```

Open http://localhost:8000 and sign in as `test@example.com` with the password `password`.

### Non-interactive (CI and AI agents)

Every question has a flag, and `--yes` takes the defaults for the rest, so scripts and coding agents can run it without the wizard:

```bash
npx create-larago my-saas --template dashboard --db postgres,redis --theme ocean --yes
npx create-larago my-app  --template dashboard --frontend react --db postgres --features verification --yes
npx create-larago my-api  --template api --db mysql,mongo --yes
pnpm dlx create-larago my-app --template barebone --db sqlite --pm pnpm --yes
npx create-larago my-app  --template barebone --rendering csr --yes    # no Node in production
npx create-larago my-site --template views --db postgres --yes          # Go templates and Tailwind
```

All options are in the [installer docs](site/src/content/docs/docs/cli.md).

### With an AI agent

```bash
npx create-larago --print-prompt
```

Paste the output into your agent. It asks for your choices, runs the installer, then checks that the tests and the build pass. Agents that run commands themselves can add `--json` to get the next steps and verify commands as JSON, and `--dry-run` previews a setup without writing files.

## Tech stack

| Layer | Technology |
| :--- | :--- |
| Backend | [Laravel for Go](https://go.laravel.com) v0.7.0, Go 1.27 |
| Frontend | [Svelte 5](https://svelte.dev) runes or [React 19](https://react.dev), [Inertia v3](https://inertiajs.com) with server-side rendering, TypeScript, [Vite 8](https://vite.dev), or Go `html/template` views |
| UI | [Loopo](https://github.com/jubayer910/Loopo) tokens and components, [shadcn-svelte](https://shadcn-svelte.com) on [Bits UI](https://bits-ui.com) with [zod](https://zod.dev) forms, or [shadcn/ui](https://ui.shadcn.com) on Radix with [react-hook-form](https://react-hook-form.com) + [zod](https://zod.dev), [Tailwind CSS v4](https://tailwindcss.com), [Lucide](https://lucide.dev), Geist |
| Data | SQLite (pure Go), PostgreSQL, MySQL/MariaDB, MongoDB, Redis |
| Tests | Go feature tests, `svelte-check` or `tsc`, Vitest with Testing Library, Playwright end-to-end tests, Node tests, a preset smoke matrix and server-side render checks of every page for the installer |

## Commands

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Go server with reload, queue worker and Vite together |
| `npm run build` | Builds the frontend into `public/build` |
| `npm run build:ssr` | Builds the frontend and the SSR bundle in `bootstrap/ssr` (server-side rendering) |
| `npm run ssr` | Runs the SSR server beside the binary in production |
| `CGO_ENABLED=0 go build -o app .` | Builds the single binary (after `npm run build` or `npm run build:ssr`) |
| `go test ./...` | Runs the Go tests |
| `npm run check` | `svelte-check` (or `tsc` in React projects), ESLint and Prettier |
| `go run . <command>` | App commands: `migrate`, `db:seed`, `route:list`, `queue:work` |
| `docker build -t my-app .` | Builds an Alpine image: the binary, plus Node and the SSR bundle when pages render on the server |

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

- Dashboard design, tokens and components ported to Svelte and React from [Loopo](https://github.com/jubayer910/Loopo) by [Ingot UI](https://ingotui.com/systems/loopo) (MIT). Thanks to [@jubayer6910](https://x.com/jubayer6910) for open-sourcing it. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Based on [laravel-go-react-starter-kit](https://github.com/rahmatrdn/laravel-go-react-starter-kit) by [rahmatrdn](https://github.com/rahmatrdn).
- Built on [Laravel for Go](https://go.laravel.com), with components from [shadcn-svelte](https://shadcn-svelte.com) and [shadcn/ui](https://ui.shadcn.com).

Released under the [MIT license](LICENSE.md).
