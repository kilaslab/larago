---
title: Installer options
description: The setup wizard and every flag of create-larago.
---

```bash
npm create larago@latest [directory] -- [options]
pnpm create larago [directory] [options]
bun create larago [directory] [options]
npx create-larago [directory] [options]
```

## The wizard

Run it with no options and it asks, one question at a time, with the defaults selected:

1. Project folder
2. Template: dashboard, barebone, views or API only
3. Frontend: Svelte or React (dashboard and barebone only)
4. Rendering: server-side (the default) or client-side only (dashboard and barebone only)
5. Databases: tick any mix
6. Colour preset and package manager (not asked for API only), features and testing (dashboard and barebone only)
7. Install dependencies and set up the database now?
8. Make a git repository with a first commit?

Then it shows a summary. Pick **Create the project**, **Change an answer** to go through the questions again with your answers preselected, or **Cancel**.

## Flags

Any option you pass is not asked again. `--yes` takes the defaults for everything else and asks nothing, which is what CI and coding agents need.

| Option | Values | Default |
| --- | --- | --- |
| `-t`, `--template` | `dashboard`, `barebone`, `views`, `api` | `dashboard` |
| `-f`, `--frontend` | `svelte`, `react` | `svelte` |
| `-r`, `--rendering` | `ssr` (pages render on the server first), `csr` (in the browser only, one Go binary) | `ssr` |
| `-d`, `--db` | comma list of `sqlite`, `postgres`, `mysql`, `mongo`, `redis` | `sqlite` |
| `--theme` | `loopo`, `ocean`, `forest`, `grape`, `mono` | `loopo` |
| `--features` | comma list of features: `verification`, `two-factor`, `api-tokens`, `terms`, `ai`, or `none` | `none` |
| `--testing` | comma list of test tools: `vitest`, `playwright`, or `none` | `vitest,playwright` |
| `--pm` | `npm`, `pnpm`, `bun` | the one that ran the installer |
| `-y`, `--yes` | accept defaults for anything not given | off |
| `--no-install` | skip `go mod tidy`, the package install, `key:generate` and `migrate` | off |
| `--no-git` | skip `git init` and the first commit | off (skipped anyway inside an existing repository) |
| `--dry-run` | show the file count, top-level folders and next steps, write nothing | off |
| `--json` | print a JSON summary on stdout: options, next steps, sign-in, verify commands; no questions, logs go to stderr | off |
| `--print-prompt` | print a prompt for coding agents and exit | off |

`pg`, `postgresql`, `mariadb` and `mongodb` work as names too.

## Rules

- One SQL database is required, because users, sessions, cache tables and migrations live in SQL. If you pick only `mongo` or `redis`, the installer adds SQLite and tells you.
- With several SQL databases, the first one in the order SQLite, PostgreSQL, MySQL becomes `DATABASE_URL`. The others are in `.env.example` as comments, and their drivers are compiled in, so a switch is a change in `.env` only.
- `--frontend`, `--rendering`, `--theme`, `--features`, `--testing` and `--pm` do nothing for `api`, which has no frontend. `--frontend`, `--rendering`, `--features` and `--testing` do nothing for `views`, whose pages are Go templates. The installer says which ones it ignored. Go code is checked by `go vet` and `gofmt` in every template.
- See [Templates](../templates/#server-side-or-client-side-rendering) for what `--rendering` changes.
- Every UI project gets the [profile page](../account/). In `dashboard` and `barebone`, `--features verification` adds email verification, `--features two-factor` adds two-factor authentication, `--features api-tokens` adds an API tokens page, `--features terms` adds Terms of Service and Privacy Policy pages and `--features ai` adds an [AI assistant](../assistant/); a feature left out generates none of its code.

## Tests

Dashboard and barebone projects get two test tools by default. `--testing` picks them. A tool left out generates none of its config, test files, npm scripts, packages or CI steps.

- `vitest`: unit and component tests with Testing Library in jsdom. The tests sit next to the code: the login form test and the `useZodForm` test are examples. Run them with `npm test`. CI runs them too.
- `playwright`: end-to-end tests in Chromium, in `tests/e2e/`. The example test registers a user, opens the dashboard and signs out. `npm run test:e2e` builds the frontend, migrates a fresh SQLite database (`storage/e2e.sqlite`) and starts the Go app for the tests. Install the browser once with `npx playwright install chromium`. CI runs the tests in a separate job.
- The end-to-end tests always use SQLite. If you pick only PostgreSQL or MySQL, the SQLite driver is still compiled in for them.

## Package managers

The installer picks the package manager that ran it: `pnpm create` gives a pnpm project, `bun create` a Bun one. `--pm` overrides that, which helps with `npx`.

With `bun create`, pass the long options (`--template api --db postgres --yes`). Bun reads short ones like `-t`, `-f`, `-d` and `-y` as its own and stops with `Invalid Argument`. `bunx create-larago` takes both.

The project then uses it everywhere: the `package.json` scripts, `README.md`, `AGENTS.md`, the agent skills, the `Dockerfile` and the CI workflow.

The starter ships npm's `package-lock.json`, which CI tests. For pnpm the installer runs `pnpm import` and for Bun `bun install` migrates it, so all three install the same versions. Then `package-lock.json` is removed and `pnpm-lock.yaml` or `bun.lock` takes its place. Commit that lockfile: the Dockerfile and CI install with `--frozen-lockfile`.

## Lint and format

Dashboard and barebone projects lint with ESLint and format with Prettier. Svelte projects add `eslint-plugin-svelte` and `prettier-plugin-svelte` and type-check with svelte-check; React projects add `eslint-plugin-react-hooks` (with the React Compiler rules) and type-check with `tsc`. The scripts are the same in both: `lint`, `format`, `check` (type check, ESLint and the Prettier check) and `check:fix`. CI runs `check`.

We tried Biome and Oxlint too. Both are much faster, but neither covers a whole `.svelte` file yet: Biome's Svelte support is still partial and rejected valid Svelte 5 syntax in this template, Oxlint only reads the `<script>` part, and oxfmt does not format `.svelte`. So there is one setup, the one the Svelte team maintains plugins for.

## Examples

```bash
# Full dashboard on PostgreSQL with Redis for sessions, cache and queues
npx create-larago acme --template dashboard --db postgres,redis --yes

# Login and an empty shell on MySQL, with a MongoDB client, green brand colour
npx create-larago acme -t barebone -d mysql,mongo --theme forest -y

# The same dashboard in React, with react-hook-form + zod forms and email verification
npx create-larago acme --template dashboard --frontend react --db postgres --features verification --yes

# Client-side rendering only: production is the Go binary alone, no Node
npx create-larago acme -t barebone --rendering csr -y

# Go templates and Tailwind, no JavaScript framework
npx create-larago acme -t views -d postgres -y

# Same dashboard with pnpm, from npx
npx create-larago acme -t dashboard -d sqlite --pm pnpm -y

# Go-only API, files only, install later
npx create-larago acme-api -t api -d sqlite -y --no-install
```

At the end, the installer prints the exact command that recreates the same setup.

## Preview first, or script it

`--dry-run` renders the project into a temporary folder, reports what it would create and removes it again. Add `--json` to get the same as JSON, which is handy in scripts and for agents:

```bash
npx create-larago acme -t barebone -d postgres,redis --dry-run --json
```

```json
{
  "dryRun": true,
  "name": "acme",
  "files": 250,
  "options": { "template": "barebone", "databases": ["postgres", "redis"], "features": [], "primary": "postgres" },
  "nextSteps": ["cd acme", "docker compose up -d", "go mod tidy", "..."],
  "signIn": "Open http://localhost:8000 and sign in as test@example.com / password",
  "verify": ["go vet ./...", "go test ./...", "npm run check", "npm run build"],
  "command": "npx create-larago@latest acme --template barebone --db postgres,redis --theme loopo --yes"
}
```

Without `--dry-run`, `--json` creates the project and adds `done`, which says whether the Go setup and the package install already ran.
