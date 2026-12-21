# Installation guide

This guide installs the starter on your computer, runs it in development, and builds the single binary.

## 1. Prerequisites

Install these tools first:

| Tool | Version | Check |
| :--- | :--- | :--- |
| Go | 1.27 or later | `go version` |
| Node.js | 22.18+ or 24.11+ | `node --version` |
| npm | comes with Node.js | `npm --version` |
| Git | any | `git --version` |

You do not need a C compiler. The SQLite driver is pure Go.

The `laravel` CLI is optional. This guide uses `go run . <command>`, which does the same thing.

## 2. Create the project

The installer asks for a template (dashboard, barebone, views or API only), the frontend and how pages render (server-side by default, or client-side only), the databases and a colour preset, then copies only what you picked:

```bash
npm create larago@latest my-app
cd my-app
```

It can also run steps 3 to 6 for you. To work on the starter itself instead, clone it:

```bash
git clone https://github.com/kilaslab/larago.git my-app
cd my-app
```

## 3. Install the dependencies

```bash
go mod download
npm install
```

## 4. Make the environment file

```bash
cp .env.example .env
```

The default database is SQLite, in `storage/database.sqlite`:

```env
DATABASE_URL=sqlite:storage/database.sqlite
```

To use PostgreSQL, MySQL, MongoDB or Redis, read the [database guide](database.md) before step 6.

## 5. Generate the application key

```bash
go run . key:generate
```

This command writes `APP_KEY` into `.env`. Laravel uses the key to encrypt sessions and cookies.

## 6. Migrate and seed the database

```bash
go run . migrate --seed
```

The seeders make the access levels, the sidebar menus and one user:

- Email: `test@example.com`
- Password: `password`

Change this password after the first login in production.

## 7. Start the development servers

```bash
npm run dev
```

This command starts three processes:

- the Go server on http://localhost:8000, which restarts when a Go file changes
- the queue worker
- the Vite dev server, which updates the page when a page, component or CSS file changes

Open http://localhost:8000 and log in.

## 8. Build the binary

1. Build the frontend:

   ```bash
   npm run build
   ```

   If your pages render on the server (`INERTIA_SSR=true`, the default for the dashboard and barebone templates), run `npm run build:ssr` instead. It also builds the SSR bundle into `bootstrap/ssr`, and in production you run `npm run ssr` (or `node bootstrap/ssr/app.js`) beside the binary. When that server is down, pages render in the browser instead.

2. Build the binary. It embeds `public/build`, so always build the frontend first:

   ```bash
   CGO_ENABLED=0 go build -ldflags="-s -w" -o app .
   ```

3. For a Linux server:

   ```bash
   CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o app .
   ```

4. Test the binary in an empty folder:

   ```bash
   mkdir /tmp/app-test
   cp app .env /tmp/app-test/
   cd /tmp/app-test
   ./app migrate --seed
   ./app
   ```

The binary creates `storage/` and the SQLite file on first start. When a file is on disk in `public/`, the app serves the disk copy. Otherwise it serves the embedded copy.

## 9. Check your work

```bash
go test ./...
npm run check
```

## Troubleshooting

| Problem | Fix |
| :--- | :--- |
| The page has no styles, or the log says "Vite manifest not found" | Run `npm run build`, or start `npm run dev`. |
| `vite: ... isn't in the manifest` | Your `public/build` is old. Run `npm run build` again. |
| `400 Bad Request` in production | Set `APP_URL` to the URL that users open. |
| `unable to open database file` | The folder of the SQLite file does not exist and is not `storage/`. Make the folder, or use a path in `storage/`. |

## Install with a coding agent

Run `npx create-larago --print-prompt` and paste what it prints into your coding agent (Claude Code, Codex, Cursor, Gemini CLI). The agent asks which template, databases, colour preset and package manager you want, runs the installer, then checks that the tests and the build pass.

To skip the questions, add your choices: `npx create-larago my-saas --template dashboard --db postgres,redis --print-prompt`.
