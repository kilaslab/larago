---
title: Templates
description: What dashboard, barebone, views and api each include.
---

| | dashboard | barebone | views | api |
| --- | :---: | :---: | :---: | :---: |
| Session login, register, password reset | ✓ | ✓ | ✓ | |
| [Profile page](../account/): name, email, photo, password, browser sessions, delete account | ✓ | ✓ | ✓ | |
| Email verification (`--features verification`) | optional | optional | | |
| Two-factor authentication (`--features two-factor`) | optional | optional | | |
| API tokens page with permissions (`--features api-tokens`) | optional | optional | | |
| [AI assistant](../assistant/) (`--features ai`) | optional | optional | | |
| Vitest and Playwright tests (`--testing`) | on by default | on by default | | |
| Go feature tests | ✓ | ✓ | ✓ | ✓ |
| Bearer token API auth (`/api/login`) | ✓ | ✓ | ✓ | ✓ |
| Loopo app shell (sidebar, header, dark mode) | ✓ | ✓ | header and dark mode | |
| Analytics dashboard with charts | ✓ | | | |
| Users, access levels, sidebar menus (CRUD) | ✓ | | | |
| Inertia and Tailwind v4 with Svelte 5 + shadcn-svelte, or React 19 + shadcn/ui | ✓ | ✓ | | |
| Server-side rendering, or client-only with `--rendering csr` | ✓ | ✓ | | |
| Go `html/template` views and Tailwind v4, no JavaScript framework | | | ✓ | |
| Single binary, Dockerfile, CI workflow | ✓ | ✓ | ✓ | ✓ |

## Svelte or React

`dashboard` and `barebone` come with either frontend: `--frontend svelte` (the default) or `--frontend react`. Both have the same pages, layouts, Loopo components, colour presets and tests; only the language of `resources/js` changes.

| | Svelte | React |
| --- | --- | --- |
| Pages | `.svelte`, runes | `.tsx`, function components |
| UI kit | shadcn-svelte (Bits UI) | shadcn/ui (Radix) |
| Forms | zod + Inertia `useForm` through `@/lib/form.svelte`, Go errors on `form.errors` | react-hook-form + zod through `@/lib/form`, Go errors mapped onto fields |
| Type check | svelte-check | tsc |
| Agent skills | `inertia-frontend`, `svelte-*`, `shadcn-svelte` | `inertia-frontend` (React), `shadcn` |

There is no TanStack Query: Inertia props and partial reloads already load the data.

## Server-side or client-side rendering

`dashboard` and `barebone` render pages on the server by default (`--rendering ssr`). The first page load arrives as full HTML from a small Node server that runs beside the Go binary, so search engines and slow phones see the content before the JavaScript loads. After that, Inertia swaps pages in the browser as usual.

| | `--rendering ssr` (default) | `--rendering csr` |
| --- | --- | --- |
| First page load | HTML rendered by Node, then hydrated | an empty `<div id="app">`, rendered in the browser |
| Production | `./app` and `node bootstrap/ssr/app.js` side by side (the Dockerfile runs both on `node:24-alpine`) | `./app` alone (the Dockerfile uses `alpine`) |
| Build | `npm run build:ssr` | `npm run build` |
| `.env` | `INERTIA_SSR=true`, `INERTIA_SSR_URL=http://127.0.0.1:13714` | `INERTIA_SSR=false` |

If the SSR server is down or a page throws while rendering on the server, the Go app logs the error and the page renders in the browser, so a broken SSR server never takes the site down. Keep browser-only code (`window`, `document`, `localStorage`) in `onMount`/`$effect` or `useEffect`, and call `inertia.WithoutSSR(r)` in a handler whose page cannot render on the server.

To switch an SSR project to client-only later, set `INERTIA_SSR=false`, use `inertia({ ssr: false })` in `vite.config.ts` and build with `npm run build`. To go the other way, generate a fresh project with `--rendering ssr` and copy `vite.config.ts`, the `build:ssr` and `ssr` scripts and the Dockerfile.

## dashboard

Everything. The sidebar comes from the database and each access level sees its own menu. The admin screens (users, access levels, sidebar menus) open only for access levels of 50 (`models.AdminLevel`) and up; new sign-ups get the `user` level. The analytics page is demo data built from the [Loopo components](../theming/#components), ready to swap for yours.

## barebone

Auth and the app shell with an empty dashboard page. Pick this when you want the design system but your own screens. The Loopo components are all there to use.

## views

Go and Tailwind, without a JavaScript framework, the way Blade pages work in PHP Laravel. Pages are Go `html/template` files in `resources/views`, rendered on the server with `web.View("auth.login", data)`: sign in, register, password reset, a dashboard and the profile page (name and email, photo, password, browser sessions, delete account). Forms are plain HTML forms that post back and show errors and old input from the session. Vite builds the Tailwind CSS into `public/build`, and the binary embeds the views and the CSS, so Node is only for development and the Docker build.

The optional features (`--features`), Vitest and Playwright are not in this template yet, and `--frontend`, `--rendering` and `--testing` are ignored. The framework's `views.md` and `templates.md` docs (installed with `go.laravel.com`; your agent finds them through the `writing-laravel-go-apps` skill) cover layouts, components and the helpers a view can call.

## api

Go only: no `package.json`, no Vite, no Svelte or React. `/` returns a small JSON index and every endpoint lives in `routes/api.go`. See [API auth](../api-auth/).
