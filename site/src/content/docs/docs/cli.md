---
title: Installer options
description: Every flag of create-laravel-go-svelte.
---

```bash
npm create laravel-go-svelte@latest [directory] -- [options]
pnpm create laravel-go-svelte [directory] [options]
bun create laravel-go-svelte [directory] [options]
npx create-laravel-go-svelte [directory] [options]
```

With no options, the installer asks. Any option you pass is not asked again.

| Option | Values | Default |
| --- | --- | --- |
| `-t`, `--template` | `dashboard`, `barebone`, `api` | `dashboard` |
| `-d`, `--db` | comma list of `sqlite`, `postgres`, `mysql`, `mongo`, `redis` | `sqlite` |
| `--theme` | `loopo`, `ocean`, `forest`, `grape`, `mono` | `loopo` |
| `--pm` | `npm`, `pnpm`, `bun` | the one that ran the installer |
| `--lint` | `eslint` (ESLint + Prettier), `biome`, `oxc` (Oxlint + Prettier) | `eslint` |
| `-y`, `--yes` | accept defaults for anything not given | off |
| `--no-install` | skip `go mod tidy`, the package install, `key:generate` and `migrate` | off |
| `--dry-run` | show the file count, top-level folders and next steps, write nothing | off |
| `--json` | print a JSON summary on stdout: options, next steps, sign-in, verify commands; no questions, logs go to stderr | off |
| `--print-prompt` | print a prompt for coding agents and exit | off |

`pg`, `postgresql`, `mariadb` and `mongodb` work as names too.

## Rules

- One SQL database is required, because users, sessions, cache tables and migrations live in SQL. If you pick only `mongo` or `redis`, the installer adds SQLite and tells you.
- With several SQL databases, the first one in the order SQLite, PostgreSQL, MySQL becomes `DATABASE_URL`. The others are in `.env.example` as comments, and their drivers are compiled in, so a switch is a change in `.env` only.
- `--theme`, `--pm` and `--lint` do nothing for `api`, which has no frontend. Go code is checked by `go vet` and `gofmt` in every template.

## Package managers

The installer picks the package manager that ran it: `pnpm create` gives a pnpm project, `bun create` a Bun one. `--pm` overrides that, which helps with `npx`.

The project then uses it everywhere: the `package.json` scripts, `README.md`, `AGENTS.md`, the agent skills, the `Dockerfile` and the CI workflow.

The starter ships npm's `package-lock.json`, which CI tests. For pnpm the installer runs `pnpm import` and for Bun `bun install` migrates it, so all three install the same versions. Then `package-lock.json` is removed and `pnpm-lock.yaml` or `bun.lock` takes its place. Commit that lockfile: the Dockerfile and CI install with `--frozen-lockfile`.

## Lint and format

Every UI project has the same four scripts, whatever the tool: `lint`, `format`, `check` (svelte-check, the linter and the format check) and `check:fix`. CI runs `check`.

| Choice | Lints `.svelte` | Formats `.svelte` | Speed | When to pick it |
| --- | --- | --- | --- | --- |
| `eslint` (default) | Yes: script, markup and runes, through `eslint-plugin-svelte` | Yes: `prettier-plugin-svelte`, maintained by the Svelte team | Slowest (a few seconds here) | You want the checks the Svelte ecosystem builds for: the safe default |
| `biome` | Partly: Svelte support is still marked partial and experimental | Yes, in its own style; some valid Svelte 5 syntax does not parse yet | Fast, one binary | You want one tool and fewer packages, and accept rough edges in `.svelte` |
| `oxc` | Only the `<script>` part | No: oxfmt skips `.svelte`, so Prettier stays | Fastest lint | You want quick lint on TypeScript and keep Prettier for formatting |

svelte-check runs with all three, so type errors and the Svelte compiler's accessibility warnings are caught either way. With `biome` the installer runs `check:fix` once after the install, because Biome formats differently from the Prettier-formatted template; with `--no-install`, run it yourself after installing.

## Examples

```bash
# Full dashboard on PostgreSQL with Redis for sessions, cache and queues
npx create-laravel-go-svelte acme --template dashboard --db postgres,redis --yes

# Login and an empty shell on MySQL, with a MongoDB client, green brand colour
npx create-laravel-go-svelte acme -t barebone -d mysql,mongo --theme forest -y

# Same dashboard with pnpm, from npx
npx create-laravel-go-svelte acme -t dashboard -d sqlite --pm pnpm -y

# Barebone with Biome instead of ESLint + Prettier
npx create-laravel-go-svelte acme -t barebone --lint biome -y

# Go-only API, files only, install later
npx create-laravel-go-svelte acme-api -t api -d sqlite -y --no-install
```

At the end, the installer prints the exact command that recreates the same setup.

## Preview first, or script it

`--dry-run` renders the project into a temporary folder, reports what it would create and removes it again. Add `--json` to get the same as JSON, which is handy in scripts and for agents:

```bash
npx create-laravel-go-svelte acme -t barebone -d postgres,redis --dry-run --json
```

```json
{
  "dryRun": true,
  "name": "acme",
  "files": 250,
  "options": { "template": "barebone", "databases": ["postgres", "redis"], "primary": "postgres" },
  "nextSteps": ["cd acme", "docker compose up -d", "go mod tidy", "..."],
  "signIn": "Open http://localhost:8000 and sign in as test@example.com / password",
  "verify": ["go vet ./...", "go test ./...", "npm run check", "npm run build"],
  "command": "npx create-laravel-go-svelte@latest acme --template barebone --db postgres,redis --theme loopo --yes"
}
```

Without `--dry-run`, `--json` creates the project and adds `done`, which says whether the Go setup and the package install already ran.
