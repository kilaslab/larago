# Laravel Go Svelte Starter

A full-stack starter that compiles to **one binary**: Laravel for Go on the server, Inertia and Svelte 5 in the browser.

[![Go](https://img.shields.io/badge/Go-1.27-00ADD8?logo=go&logoColor=white)](https://go.dev)
[![Laravel for Go](https://img.shields.io/badge/Laravel%20for%20Go-v0.3.0-FF2D20?logo=laravel&logoColor=white)](https://go.laravel.com)
[![Svelte](https://img.shields.io/badge/Svelte-5-FF3E00?logo=svelte&logoColor=white)](https://svelte.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Database](https://img.shields.io/badge/DB-SQLite%20%7C%20PostgreSQL-003B57?logo=sqlite&logoColor=white)](docs/database.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE.md)

<!-- Screenshot placeholder: save a screenshot as docs/images/screenshot.png, then replace this comment with:
![Dashboard](docs/images/screenshot.png) -->

## Features

- **One binary.** `go build` embeds the views, the database schema and the Vite build. Copy the binary and a `.env` file to a server, and run it.
- **Authentication.** Log in, register, log out, forgot password, reset password and change password.
- **Admin panel.** Dashboard with charts, user management, user access levels and a dynamic sidebar menu.
- **Dynamic sidebar.** Create, edit, reorder (drag and drop) and limit menus to access levels. The menu tree is cached and cleared on each change.
- **Svelte 5 UI.** A dashboard and auth screens in the [Loopo](https://github.com/jubayer910/Loopo) design system, shadcn-svelte components on Bits UI, Tailwind CSS v4, five colour presets, and a light and dark mode.
- **SQLite or PostgreSQL.** SQLite is the default. Change one line in `.env` to use PostgreSQL.
- **Ready for agents.** `AGENTS.md` and `.agents/skills/` tell coding agents how this project works.

## Tech stack

| Layer | Technology |
| :--- | :--- |
| Backend | [Laravel for Go](https://go.laravel.com) v0.3.0 (`go.laravel.com`), Go 1.27 |
| Frontend | [Svelte 5](https://svelte.dev) with runes, [Inertia.js v3](https://inertiajs.com) (`@inertiajs/svelte`), TypeScript |
| UI | [shadcn-svelte](https://shadcn-svelte.com) on [Bits UI](https://bits-ui.com), [Tailwind CSS v4](https://tailwindcss.com), [Lucide](https://lucide.dev) icons, [LayerChart](https://layerchart.com) |
| Build | [Vite 8](https://vite.dev), `laravel-vite-plugin`, `@inertiajs/vite` |
| Database | SQLite (pure Go driver, no CGO) or PostgreSQL |
| Tests | Go feature tests with `laraveltest`, `svelte-check` |

## Quick start

You need Go 1.27+ and Node.js 22.18+ (or 24.11+).

```bash
git clone https://github.com/underworld14/laravel-go-svelte.git my-app
cd my-app
npm install
cp .env.example .env
go run . key:generate
go run . migrate --seed
npm run dev
```

Open http://localhost:8000. Log in as `test@example.com` with the password `password`.

The full steps are in the [installation guide](docs/installation.md).

## Build one binary

1. Build the frontend into `public/build`:

   ```bash
   npm run build
   ```

2. Build the binary. `main.go` embeds `public/`, so run this step after step 1:

   ```bash
   CGO_ENABLED=0 go build -ldflags="-s -w" -o app .
   ```

3. For a Linux server, cross-compile from any machine:

   ```bash
   CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o app .
   ```

## Deploy

Copy `app` and `.env` to a folder on the server. Then run these commands in that folder:

```bash
./app key:generate
./app migrate --force
./app
```

- Set `APP_ENV=production`, `APP_DEBUG=false` and `APP_URL` in `.env`. In production, Laravel answers only requests for the `APP_URL` host. Other hosts get `400 Bad Request`.
- The binary creates `storage/` on start. Keep `storage/` between deploys, because the SQLite database is there.
- Run a queue worker as a second process: `./app queue:work`.

### Docker

The image has one runtime file: the binary.

```bash
docker build -t my-app .
docker run -d --name my-app -p 8000:8000 \
  -e APP_KEY="base64:$(head -c 32 /dev/urandom | base64)" \
  -e APP_URL=http://localhost:8000 \
  -v my-app-storage:/app/storage \
  my-app
docker exec my-app ./app migrate --seed --force
```

## Project structure

```text
├── main.go                 # Embeds public/ and starts the app
├── bootstrap/
│   ├── app.go              # Options: routes, middleware, drivers, shared props
│   └── assets.go           # Serves the embedded public/ files and Vite build
├── commands/               # Console commands and scheduled tasks
├── database/
│   ├── factories/          # Model factories
│   ├── migrations/         # Go migrations
│   ├── schema/             # Embedded schema dumps
│   └── seeders/            # Seeders
├── docs/                   # Installation and database guides
├── events/  listeners/     # Events and listeners
├── handlers/               # HTTP and Inertia handlers
├── jobs/                   # Queued jobs
├── models/                 # Models
├── public/                 # Static files; Vite writes public/build
├── repositories/sql/       # SQL queries
├── resources/
│   ├── css/app.css         # Tailwind CSS v4 and theme tokens
│   ├── js/
│   │   ├── components/loopo/  # Loopo dashboard components (charts, KPI cards, badges)
│   │   ├── components/ui/  # shadcn-svelte components
│   │   ├── layouts/        # AppLayout and AuthLayout
│   │   ├── lib/            # Helpers (cn, icons, flash toast)
│   │   ├── pages/          # Inertia pages (.svelte)
│   │   └── types/          # TypeScript types
│   └── views/app.html      # Root HTML view
├── routes/                 # Web, API and channel routes
├── services/               # Application services
├── tests/feature/          # Feature tests
└── usecases/               # Business logic
```

## Scripts

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Starts the Go server (with reload), the queue worker and the Vite dev server |
| `npm run build` | Builds the frontend into `public/build` |
| `npm run build:ssr` | Builds the frontend and the SSR bundle in `bootstrap/ssr` |
| `npm run types:check` | Runs `svelte-check` |
| `npm run check` | Runs `svelte-check` and the Prettier check |
| `npm run check:fix` | Formats the frontend with Prettier |
| `go run . <command>` | Runs an app command, such as `migrate`, `db:seed` or `route:list` |
| `go test ./...` | Runs the Go tests |
| `go vet ./...` | Vets the Go code |

## Testing

```bash
go test ./...
npm run check
```

The feature tests use the database in `DATABASE_URL`. They make a separate test database and do not touch your data. To test on PostgreSQL, set `DATABASE_URL` to a PostgreSQL URL first. See the [database guide](docs/database.md).

## Guides

- [Installation guide](docs/installation.md)
- [Switch between SQLite and PostgreSQL](docs/database.md)
- [Install with a coding agent](docs/installation.md#install-with-a-coding-agent)

## License and credits

This project is open-source software under the [MIT license](LICENSE.md).

- Based on [laravel-go-react-starter-kit](https://github.com/rahmatrdn/laravel-go-react-starter-kit) by [rahmatrdn](https://github.com/rahmatrdn).
- Built on [Laravel for Go](https://go.laravel.com) by Laravel.
- Dashboard design, tokens and components ported to Svelte from [Loopo](https://github.com/jubayer910/Loopo) by [Ingot UI](https://ingotui.com/systems/loopo) (MIT). Thanks to [@jubayer6910](https://x.com/jubayer6910) for open-sourcing it. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- UI components from [shadcn-svelte](https://shadcn-svelte.com).
