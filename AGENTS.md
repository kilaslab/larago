# Laravel for Go Application

<!-- @lgs-if svelte -->
This is a full-stack Laravel for Go application with an Inertia + Svelte 5 + TypeScript + shadcn-svelte + Tailwind CSS v4 frontend. Forms use zod schemas with Inertia's `useForm`. `go build` makes one binary that holds the backend and the built frontend.
<!-- @lgs-end -->
<!-- @lgs-if react -->
This is a full-stack Laravel for Go application with an Inertia + React 19 + TypeScript + shadcn/ui + Tailwind CSS v4 frontend. Forms use react-hook-form with zod schemas. `go build` makes one binary that holds the backend and the built frontend.
<!-- @lgs-end -->
<!-- @lgs-if ssr -->
Pages are rendered on the server for the first load: `npm run build:ssr` also builds `bootstrap/ssr/app.js`, and `npm run ssr` runs it beside the binary (`INERTIA_SSR=true`, `INERTIA_SSR_URL`). If the SSR server is down, Go logs the error and the browser renders the page. See the `inertia-frontend` skill before you touch browser-only APIs.
<!-- @lgs-end -->
<!-- @lgs-if views -->
This is a full-stack Laravel for Go application whose pages are Go `html/template` views rendered on the server (`web.View`), styled with Tailwind CSS v4 through Vite. There is no JavaScript framework: forms are plain HTML forms that post back, redirect and show errors and old input from the session. `go build` makes one binary that holds the backend, the views and the built CSS.
<!-- @lgs-end -->
<!-- @lgs-if inertia & !ssr -->
Pages render in the browser only (`INERTIA_SSR=false`), so the binary needs no Node at runtime.
<!-- @lgs-end -->
<!-- @lgs-if api -->
This is an API-only Laravel for Go application. Clients authenticate with bearer tokens from `POST /api/login` or `POST /api/register`. `go build` makes one binary.
<!-- @lgs-end -->

## Project Layout

- `main.go` — Embeds `public/` (with the Vite build in `public/build`) and passes it to `bootstrap.Options`.
- `bootstrap/app.go` — Application options (`bootstrap.Options(public)`), routes, middleware, SQL database drivers (picked by the `DATABASE_URL` scheme), migrations, seeders, commands, schedule, listeners, jobs, and services.
- `bootstrap/assets.go` — Serves the embedded `public/` files when they are not on disk.
- `routes/` — Route definitions (`web.go`, `api.go`, `channels.go`).
- `handlers/` — One package per resource, with package-level handler functions (`sessions.Store`, `users.Index`). Each package holds the forms that it validates.
- `support/apitokens` — Issues and checks API bearer tokens. Guard API routes that change data with `apitokens.Require("create")` and the like.
<!-- @lgs-if ui -->
- `actions/` — Plain functions for operations that more than one handler uses, such as `actions.RevokeAPITokens`. They take the context or the request first.
<!-- @lgs-end -->
- `models/` — Database models (and `CurrentUser`).
- `services/` — Application services built in `services.New` and accessed via `services.From(ctx)`.
<!-- @lgs-if mongo -->
- `services/mongodb` — MongoDB client (`services.From(ctx).Mongo`), configured by `MONGO_URL`. Users, sessions and migrations stay in SQL.
<!-- @lgs-end -->
<!-- @lgs-if ai -->
- `agents/` — AI agents and their tools (`agents.Assistant`). `services/ai.go` picks the provider from `AI_PROVIDER`; `handlers/assistant` serves the chat at `/assistant`.
<!-- @lgs-end -->
- `commands/` — Console commands and scheduled tasks.
- `jobs/` — Queued jobs.
- `events/` & `listeners/` — Application events and listeners.
- `database/` — Migrations, seeders, and factories.
<!-- @lgs-if views -->
- `resources/views/` — Go `html/template` views. `web.View("auth.login", data)` renders `resources/views/auth/login.html`; dots are folders. A page starts with `{{template "layouts.app" .}}` and fills the layout's blocks with `{{define "content"}}` (the auth pages also fill `heading`, `description` and `footer`). Set the page title in the handler with `head.Merge(r, head.Head{Title: "Sign in"})`; `{{head}}` in the layout prints it. `layouts/base.html` holds the document, `layouts/auth.html` the sign-in pages and `layouts/app.html` the signed-in shell. `components/` holds pieces that pages include with `{{render "components.field" (dict ...)}}`.
- View helpers: `csrfField`, `methodField "PUT"`, `old "email"`, `error "email"` (add a bag name as a second argument for a form posted with a hidden `_form` input), `session "status"`, `user`, `route`, `vite`, `head`, `dict`, `merge`, `checked` and `selected`. Read the framework's `views.md` before you add one; never build HTML with string concatenation.
- `resources/css/app.css` — Tailwind v4 with the Loopo tokens and colour presets, plus the shared component classes (`btn`, `btn-primary`, `input`, `label`, `card`, `field-error`, `link`). Use those or `fu-*` utilities (`bg-fu-surface`, `text-fu-muted`, `border-fu-line`), never raw colours. `resources/css/themes/*.css` are the colour presets; switch by changing the import.
- A flash message for the next page goes through `r.Session().Flash("toast", "Saved.")`; `layouts/app.html` shows it.
<!-- @lgs-end -->
<!-- @lgs-if inertia -->
<!-- @lgs-if svelte -->
- `resources/js/pages/` — Thin Inertia Svelte pages (`.svelte`), one per `inertia.Render("users/index")`: props, layout, one module component.
- `resources/js/modules/<feature>/` — The components and functions of each feature (`modules/auth/login-form.svelte`). Zod schemas go in `<subject>.schema.ts` next to them (`modules/auth/register.schema.ts`). File names are kebab-case.
- `resources/js/components/ui/` — shadcn-svelte components, restyled to the Loopo tokens.
- `resources/js/lib/form.svelte.ts` — `useZodForm(schema, data)`: Inertia's `useForm` with a zod schema in front. `form.submitTo(method, url)` validates in the browser, then sends the parsed data; Go validation errors land on `form.errors`.
<!-- @lgs-end -->
<!-- @lgs-if react -->
- `resources/js/pages/` — Thin Inertia React pages (`.tsx`, default export), one per `inertia.Render("users/index")`: props, layout, one module component.
- `resources/js/modules/<feature>/` — The components and functions of each feature (`modules/auth/login-form.tsx`). Zod schemas go in `<subject>.schema.ts` next to them (`modules/auth/register.schema.ts`). File names are kebab-case.
- `resources/js/components/ui/` — shadcn/ui components, restyled to the Loopo tokens.
- `resources/js/lib/form.ts` — `useZodForm(schema)` (react-hook-form + zod) and `submitTo(form, method, url)`, which sends the form with Inertia and puts the Go validation errors back on the fields.
<!-- @lgs-end -->
- `resources/js/components/loopo/` — Loopo dashboard components (KPI cards, charts, badges). Import from `@/components/loopo`.
- `resources/css/loopo/tokens.css` — Loopo design tokens (`--fu-*`); `resources/css/themes/*.css` — colour presets. Switch the preset by changing the import in `resources/css/app.css`. Use `fu-*` utilities (`bg-fu-surface`, `text-fu-muted`, `border-fu-line`) or the shadcn tokens, never raw colours.
<!-- @lgs-end -->
<!-- @lgs-if dashboard -->
- `handlers/users`, `useraccesslevels`, `sidebarmenus` and `sidebarmenuorder` — The admin screens. They query the models directly. `actions/sidebarmenus.go` saves menus and caches the menu tree that every page shares.
- The admin screens (users, access levels, sidebar menus) sit behind `requireAdmin` in `routes/web.go`: only users whose access level is `models.AdminLevel` (50) or higher may open them. Hiding a sidebar link is not access control.
<!-- @lgs-end -->
<!-- @lgs-if inertia -->
- `handlers/profile`, `profilephotos`, `passwords`, `passwordconfirmations`, `browsersessions` and `account` — The account pages under `/user` (profile, photo, password, password confirmation, browser sessions, deleting the account). The page is `resources/js/pages/profile/show`, built from `resources/js/modules/profile/`.
<!-- @lgs-end -->
<!-- @lgs-if views -->
- `handlers/profile`, `profilephotos`, `passwords`, `browsersessions` and `account` — The account page under `/user/profile` (profile, photo, password, browser sessions, deleting the account). The view is `resources/views/profile/show.html`; `profile.ShowPage` is its data. Each section is its own form, and the ones that share a field name (`password`) post a hidden `_form` input so their errors land in their own bag.
<!-- @lgs-end -->
- `docs/database.md` — Switching databases, Redis and local servers.
- `tests/feature/` — Feature and direct component tests using `tests.New(t)`.
<!-- @lgs-if playwright -->
- `tests/e2e/` — Playwright end-to-end tests (`*.spec.ts`). `playwright.config.ts` builds the frontend, migrates a fresh SQLite database (`storage/e2e.sqlite`) and serves the Go app on port 8123. Keep Go files out of this folder.
<!-- @lgs-end -->

## Commands

- Run tests: `go test ./...` (filter by name, e.g. `go test ./tests/feature -run Posts`). Tests use `DATABASE_URL` from `.env`. `tests/integration` checks the real drivers (SQL CRUD, cache, queue, Redis, Mongo); set `REDIS_URL` / `MONGO_URL` in the shell to run the Redis and Mongo ones.
- Run app commands: `laravel <command>` (e.g. `laravel route:list`, `laravel list`, `laravel migrate`), or `go run . <command>` if the `laravel` CLI is not installed
- Vet Go: `go vet ./...`
- Format Go: `gofmt -w .`
<!-- @lgs-if ui -->
<!-- @lgs-if svelte -->
- Typecheck frontend: `npm run types:check` (svelte-check)
- Check/format frontend: `npm run check` / `npm run check:fix`; lint only: `npm run lint` (svelte-check + ESLint + Prettier)
<!-- @lgs-end -->
<!-- @lgs-if react -->
- Typecheck frontend: `npm run types:check` (tsc)
- Check/format frontend: `npm run check` / `npm run check:fix`; lint only: `npm run lint` (tsc + ESLint + Prettier)
<!-- @lgs-end -->
<!-- @lgs-if vitest -->
<!-- @lgs-if svelte -->
- Run frontend unit and component tests: `npm test` (Vitest with Testing Library, jsdom). Put a test next to its code: `login-form.test.ts` for a component, `form.svelte.test.ts` for code that uses runes.
<!-- @lgs-end -->
<!-- @lgs-if react -->
- Run frontend unit and component tests: `npm test` (Vitest with Testing Library, jsdom). Put a test next to its code: `login-form.test.tsx` for a component, `form.test.ts` for a hook or function.
<!-- @lgs-end -->
<!-- @lgs-end -->
<!-- @lgs-if playwright -->
- Run end-to-end tests: `npm run test:e2e` (Playwright, Chromium). Install the browser once with `npx playwright install chromium`.
<!-- @lgs-end -->
<!-- @lgs-if ssr -->
- Build frontend assets: `npm run build:ssr` (client bundle in `public/build`, SSR bundle in `bootstrap/ssr`)
- Build the binary: `npm run build:ssr && CGO_ENABLED=0 go build -o app .`, then run `./app serve` with `npm run ssr` beside it
<!-- @lgs-end -->
<!-- @lgs-if !ssr -->
- Build frontend assets: `npm run build`
- Build the single binary: `npm run build && CGO_ENABLED=0 go build -o app .`
<!-- @lgs-end -->
<!-- @lgs-end -->
<!-- @lgs-if api -->
- Build the single binary: `CGO_ENABLED=0 go build -o app .`
<!-- @lgs-end -->

<!-- @lgs-if ui -->
## Account

- Every account route acts on `models.CurrentUser(r)` only, never on an ID from the request. Keep it that way for new account actions.
- Actions that need the current password validate it with `auth.CurrentPassword` and share the `password-confirm` rate limit bucket in `routes/web.go`.
<!-- @lgs-if inertia -->
- Sensitive actions that may skip the password for a while use the `passwordconfirmations.Required` middleware: one confirmation at `POST /user/confirm-password` lasts 3 hours, and the frontend's `confirm-password-dialog` asks only when `GET /user/confirmed-password-status` says it ran out. Deleting the account and logging out other sessions still ask every time.
<!-- @lgs-end -->
- Profile photos go through `rule.Image` (checks the bytes; no SVG) and `rule.Max`, are stored under a random name on the `public` disk (`models.ProfilePhotoDisk`) and served at `/storage`. `User.WithPhotoURL` fills `profile_photo_url` for pages.
- The browser sessions list needs `SESSION_DRIVER=database`; with other drivers the list is empty and only "log out other browser sessions" shows.
<!-- @lgs-if verification -->
- Email verification is on: `auth.RequireVerifiedEmail` guards the app routes, `handlers/emailverification` serves `/email/verify`, `handlers/verifiedemails` checks the signed link, and registering or changing the email sends a link with `auth.SendVerificationLink`. Account routes stay outside it.
<!-- @lgs-end -->
<!-- @lgs-if api-tokens -->
- The API tokens page is on: `handlers/apitokens`. Look tokens up by ID and the signed-in user's ID together (see `ownToken`), never by ID alone. New abilities go in `apitokens.Abilities` in `support/apitokens`.
<!-- @lgs-end -->
<!-- @lgs-if terms -->
- Terms and privacy are on: `handlers/terms` and `handlers/privacypolicy` render `resources/markdown/terms.md` and `policy.md` for `/terms-of-service` and `/privacy-policy`. `resources.MarkdownHTML` in `resources/resources.go` embeds the files and converts them with goldmark. Registering, also through `POST /api/register`, needs `terms` accepted. The HTML is trusted only because these files ship with the app; never render user input this way.
<!-- @lgs-end -->
<!-- @lgs-if two-factor -->
- Two-factor authentication is on: `support/twofactor` has the TOTP and recovery-code helpers and the sign-in steps. The packages `handlers/twofactor`, `confirmedtwofactor`, `recoverycodes` and `twofactorchallenges` serve the profile actions and the `/two-factor-challenge` step. For users with `HasTwoFactor()`, `sessions.Store` must call `twofactor.StartLogin` and `apisessions.Store` must call `twofactor.VerifySecondFactor`. Any new way to sign in must do the same. Never put the secret or recovery codes in JSON or logs.
<!-- @lgs-end -->
<!-- @lgs-if ai -->
- The AI assistant is on: pass `ai.OwnerFromContext(r)` to every conversation query, so nobody reaches another user's chat. Whatever deletes a user must also call `actions.DeleteAssistantChats`. Tools read the user from `models.CurrentUser(ctx)`, never from their input, and return only what the answer needs, because it goes to the AI provider.
<!-- @lgs-end -->

<!-- @lgs-end -->
## Conventions

- Check the installed framework docs first. Never guess Laravel for Go APIs from Laravel PHP or other Go frameworks—use the `writing-laravel-go-apps` skill to locate and read the exact Markdown docs for the installed `go.laravel.com` version.
- Check sibling files before adding new code and match the application's existing patterns. Be disciplined about creating new folders—organize cleanly by domain, keep a model's authorization policy alongside the model (or in `policies/` if the project uses one), and group small sets of events or listeners together rather than splitting every type into its own file.
- Keep handlers lean and resource-oriented, using standard CRUD actions (`Index`, `Show`, `Create`, `Store`, `Edit`, `Update`, `Destroy`). When an operation doesn't fit those verbs, create a focused sub-resource handler package rather than adding custom verb functions to an existing resource.
- Write expressive, direct, idiomatic Go. Favor clear domain names, short cohesive functions, and shallow structure over layers of indirection (no speculative repositories or abstract wrappers). Use comments sparingly—only for a non-obvious *why*, never to narrate what the code does.
- Keep tests straightforward and focused on app behavior. Write HTTP feature tests (`client.Get`, `client.Post`, etc.) with subsystem fakes (`queuetest.New`, `mailtest.New`, etc.), and test jobs, listeners, and scheduled logic directly in their own test files. Verify changes with real tests rather than throwaway scripts, and do not test framework behavior itself.

## How to work

These rules come from the [Karpathy guidelines](https://github.com/multica-ai/andrej-karpathy-skills) (MIT). They stop the usual mistakes of coding agents. For a trivial task, use judgment.

1. **Think before you code.**
   - State your assumptions. If you are not sure, ask.
   - If the request has more than one meaning, show the options. Do not pick one silently.
   - If a simpler approach exists, say so.
   - If something is not clear, stop, name it and ask.
2. **Keep it simple.**
   - Write the minimum code that solves the problem.
   - Add no feature, abstraction, option or error path that nobody asked for.
   - If 200 lines can be 50, rewrite them.
3. **Change only what you must.**
   - Do not improve, reformat or refactor nearby code that works.
   - Match the existing style.
   - Remove the imports, variables and functions that your change made unused. Leave older dead code alone and mention it.
   - Every changed line must trace back to the request.
4. **Work to a goal you can check.**
   - Turn the task into a check: "fix the bug" becomes "write a test that fails, then make it pass".
   - For a task with steps, write a short plan with a check for each step.
   - Do not stop until the checks pass.

## Skills

Load the relevant skill under `.agents/skills/` when working on these areas:

- `writing-laravel-go-apps` — Locating version-matched framework docs, application structure, resource handlers, action functions, and Go style.
- `database-and-models` — Models, queries, relationships, forward-only migrations, schema builder, and factories.
- `validation-and-input` — Typed request bodies (`r.Validate`), query structs (`r.Query`), `validation.For` rules, and custom rules.
- `auth-and-authorization` — Session/request authentication, `models.CurrentUser`, `auth.Ability` policies, and permission checks.
- `queues-and-workflows` — Queued jobs, durable workflows, events, listeners, and scheduled tasks.
- `testing-laravel-go-apps` — Writing feature tests, database/factory/seeder setup, faking subsystems, and testing jobs and scheduled code directly.
<!-- @lgs-if ai -->
- `ai-sdk` — AI agents, tools, structured output, streaming chat, conversations, embeddings, media generation, classification, and AI fakes.
<!-- @lgs-end -->
- `upgrading-laravel-go` — Upgrading `go.laravel.com` to a newer release, migrating breaking changes, and verifying the app.
<!-- @lgs-if inertia -->
<!-- @lgs-if svelte -->
- `inertia-frontend` — Building Inertia v3 + Svelte 5 + TypeScript pages, forms, page titles, shared props, shadcn-svelte components, and Vite assets.
- `svelte-core-bestpractices` — Svelte 5 reactivity, runes, events, and styling rules. Load it before you write or change a `.svelte` file.
- `svelte-code-writer` — Svelte 5 docs lookup and the autofixer through `npx @sveltejs/mcp`. Run the autofixer on each `.svelte` file that you change.
- `shadcn-svelte` — Adding, composing, and styling shadcn-svelte components. Use the aliases in `components.json` (`@/components/ui/...`), not `$lib`.
<!-- @lgs-end -->
<!-- @lgs-if react -->
- `inertia-frontend` — Building Inertia v3 + React 19 + TypeScript pages, forms (react-hook-form + zod through `@/lib/form`), page titles, shared props and Vite assets.
- `shadcn` — Adding, composing and styling shadcn/ui components and forms (Field + react-hook-form + zod). Use the aliases in `components.json` (`@/components/ui/...`).
<!-- @lgs-end -->
<!-- @lgs-end -->
