# {{name}}

Made with [larago](https://github.com/kilaslab/larago): Laravel for Go on the backend, one binary in production.
<!-- @lgs-if svelte -->
Inertia, Svelte 5 and Tailwind v4 on the frontend, with the [Loopo](https://github.com/jubayer910/Loopo) design system.
<!-- @lgs-end -->
<!-- @lgs-if react -->
Inertia, React 19 and Tailwind v4 on the frontend, with the [Loopo](https://github.com/jubayer910/Loopo) design system. Forms use react-hook-form and zod.
<!-- @lgs-end -->
<!-- @lgs-if views -->
Pages are Go `html/template` views rendered by the server, styled with Tailwind v4 and the [Loopo](https://github.com/jubayer910/Loopo) colour presets. No JavaScript framework.
<!-- @lgs-end -->

| Choice | Value |
| --- | --- |
| Template | {{template}} |
| Databases | {{databases}} |
<!-- @lgs-if inertia -->
| Frontend | {{frontend}} |
| Rendering | {{rendering}} |
<!-- @lgs-end -->
<!-- @lgs-if ui -->
| Colour preset | {{theme}} |
<!-- @lgs-end -->
<!-- @lgs-if inertia -->
| Features | {{features}} |
| Testing | {{testing}} |
<!-- @lgs-end -->

## Requirements

- Go 1.27 or newer
<!-- @lgs-if ui -->
<!-- @lgs-if ssr -->
- Node.js 22 or newer, in development and beside the app in production for server-side rendering
<!-- @lgs-end -->
<!-- @lgs-if !ssr -->
- Node.js 22 or newer, in development only
<!-- @lgs-end -->
<!-- @lgs-end -->
<!-- @lgs-if postgres | mysql | mongo | redis -->
- Docker, for the database servers in `compose.yaml`
<!-- @lgs-end -->

## Getting started

```bash
<!-- @lgs-if postgres | mysql | mongo | redis -->
docker compose up -d          # start the database servers
<!-- @lgs-end -->
cp .env.example .env          # skip if the installer already made it
go run . key:generate
go run . migrate --seed
<!-- @lgs-if ui -->
npm install
npm run dev                   # Go server, queue worker and Vite together
<!-- @lgs-end -->
<!-- @lgs-if api -->
go run github.com/air-verse/air@v1.67.4   # Go server with live reload
<!-- @lgs-end -->
```

<!-- @lgs-if ui -->
Open http://localhost:8000 and sign in as `test@example.com` with the password `password`.
<!-- @lgs-end -->
<!-- @lgs-if api -->
The API lives under http://localhost:8000/api. Register or log in to get a bearer token:

```bash
curl -X POST localhost:8000/api/login -H 'Content-Type: application/json' \
  -d '{"email":"test@example.com","password":"password"}'
curl localhost:8000/api/user -H 'Authorization: Bearer <token>'
```
<!-- @lgs-end -->

## Commands

| Task | Command |
| --- | --- |
| Run tests | `go test ./...` |
| Vet and format Go | `go vet ./... && gofmt -w .` |
<!-- @lgs-if inertia -->
| Typecheck, lint and format-check the frontend | `npm run check` (fix with `npm run check:fix`) |
<!-- @lgs-end -->
<!-- @lgs-if ui -->
<!-- @lgs-if vitest -->
| Run the frontend unit and component tests (Vitest) | `npm test` |
<!-- @lgs-end -->
<!-- @lgs-if playwright -->
| Run the end-to-end tests (Playwright) | `npx playwright install chromium` once, then `npm run test:e2e` |
<!-- @lgs-end -->
<!-- @lgs-if ssr -->
| Build for production | `npm run build:ssr && CGO_ENABLED=0 go build -o app .` |
| Run in production | `npm run ssr` (the SSR server) beside `./app` |
<!-- @lgs-end -->
<!-- @lgs-if !ssr -->
| Build for production | `npm run build && CGO_ENABLED=0 go build -o app .` |
<!-- @lgs-end -->
<!-- @lgs-end -->
<!-- @lgs-if api -->
| Build for production | `CGO_ENABLED=0 go build -o app .` |
<!-- @lgs-end -->
| Build the Docker image | `docker build -t {{name}} .` |
| List routes | `go run . route:list` |

## Configuration

- `DATABASE_URL` picks the SQL database by its scheme: `sqlite:`, `postgres://`, `mysql://` or `mariadb://`.
<!-- @lgs-if redis -->
- Sessions, cache and queues use Redis (`REDIS_URL`). Set them back to `database` in `.env` to drop Redis.
<!-- @lgs-end -->
<!-- @lgs-if mongo -->
- `MONGO_URL` and `MONGO_DATABASE` set up the MongoDB client. Get it in a handler with `services.From(r).Mongo.Collection("posts")`.
<!-- @lgs-end -->
<!-- @lgs-if ssr -->
- Pages render on the server first (`INERTIA_SSR=true`). The Go app asks the Node SSR server at `INERTIA_SSR_URL` (default `http://127.0.0.1:13714`) for each first page load, and `npm run dev` renders through Vite. When the SSR server does not answer, the page renders in the browser and the error goes to the log. Keep browser-only code (`window`, `localStorage`, `document`) in `onMount`/`$effect` or `useEffect`, and call `inertia.WithoutSSR(r)` in a handler whose page cannot render on the server.
<!-- @lgs-end -->
<!-- @lgs-if inertia & !ssr -->
- Pages render in the browser (`INERTIA_SSR=false`), so production is the Go binary alone. To render on the server later, see the server-side rendering section of the larago docs.
<!-- @lgs-end -->
<!-- @lgs-if views -->
- Pages are Go templates in `resources/views`, rendered with `web.View("auth.login", data)` (dots are folders). Layouts live in `resources/views/layouts`, shared pieces in `resources/views/components`, and the Tailwind component classes (`btn`, `input`, `card` and the like) in `resources/css/app.css`. In debug mode the views reload from disk on every request.
<!-- @lgs-end -->
<!-- @lgs-if ui -->
- Switch the colour preset by changing the theme import in `resources/css/app.css` (loopo, ocean, forest, grape or mono).
<!-- @lgs-end -->

<!-- @lgs-if ui -->
## Account

Signed-in users manage their account at `/user/profile` (the user menu links to it): name and email, a profile photo, the password, their browser sessions, and deleting the account.
<!-- @lgs-if two-factor -->
Two-factor authentication is on: users turn it on from the profile page with an authenticator app, and from then on every sign-in, including `POST /api/login`, also asks for a 6-digit code or one of their recovery codes.
<!-- @lgs-end -->
<!-- @lgs-if api-tokens -->
API tokens are on: users make tokens with chosen permissions at `/user/api-tokens` (in the user menu). Guard API routes with `apitokens.Require("create")` and the like.
<!-- @lgs-end -->
<!-- @lgs-if verification -->
Email verification is on: new users, and users who change their email address, get a signed link by mail and are sent to `/email/verify` until they open it. With `MAIL_MAILER=log` (the default in `.env.example`) the link is written to the log.
<!-- @lgs-end -->
<!-- @lgs-if terms -->
Terms and privacy are on: sign-up asks users to accept the Terms of Service (`/terms-of-service`) and the Privacy Policy (`/privacy-policy`). Write your own text in `resources/markdown/terms.md` and `resources/markdown/policy.md` before you launch.
<!-- @lgs-end -->

<!-- @lgs-end -->
<!-- @lgs-if ai -->
## AI assistant

Signed-in users chat with an AI assistant at `/assistant`. It runs on [OpenRouter](https://openrouter.ai) with a free model: make a key at https://openrouter.ai/keys, put it in `OPENROUTER_API_KEY` in `.env` and restart the app. Free models may keep what you send them, so pick a paid model or another provider for real user data (`AI_PROVIDER` in `.env`). The agent and its example tool are in `agents/assistant.go`.

<!-- @lgs-end -->
## Working with AI agents

`AGENTS.md` (also read by Claude Code through `CLAUDE.md`) explains the layout and conventions. Point your agent at it before it writes code.
<!-- @lgs-if ui -->
<!-- @lgs-if svelte -->
`.agents/skills/` holds version-matched skills for Laravel for Go, Inertia, Svelte 5 and shadcn-svelte.
<!-- @lgs-end -->
<!-- @lgs-if react -->
`.agents/skills/` holds version-matched skills for Laravel for Go, Inertia React and shadcn/ui with react-hook-form and zod.
<!-- @lgs-end -->
<!-- @lgs-end -->
<!-- @lgs-if api | views -->
`.agents/skills/` holds version-matched skills for Laravel for Go.
<!-- @lgs-end -->

## Credits

- [Laravel for Go](https://go.laravel.com) and [larago](https://github.com/kilaslab/larago).
- Based on [laravel-go-react-starter-kit](https://github.com/rahmatrdn/laravel-go-react-starter-kit) by [rahmatrdn](https://github.com/rahmatrdn).
<!-- @lgs-if inertia -->
- Dashboard design and components ported from [Loopo](https://github.com/jubayer910/Loopo) by [Ingot UI](https://ingotui.com/systems/loopo) (MIT). See `THIRD_PARTY_NOTICES.md`.
<!-- @lgs-end -->
<!-- @lgs-if views -->
- Colour presets from [Loopo](https://github.com/jubayer910/Loopo) by [Ingot UI](https://ingotui.com/systems/loopo) (MIT). See `THIRD_PARTY_NOTICES.md`.
<!-- @lgs-end -->
