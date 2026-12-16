---
title: Templates
description: What dashboard, barebone and api each include.
---

| | dashboard | barebone | api |
| --- | :---: | :---: | :---: |
| Session login, register, password reset | ✓ | ✓ | |
| [Profile page](../account/): name, email, photo, password, browser sessions, delete account | ✓ | ✓ | |
| Email verification (`--features verification`) | optional | optional | |
| Two-factor authentication (`--features two-factor`) | optional | optional | |
| API tokens page with permissions (`--features api-tokens`) | optional | optional | |
| Vitest and Playwright tests (`--testing`) | on by default | on by default | |
| Bearer token API auth (`/api/login`) | ✓ | ✓ | ✓ |
| Loopo app shell (sidebar, header, dark mode) | ✓ | ✓ | |
| Analytics dashboard with charts | ✓ | | |
| Users, access levels, sidebar menus (CRUD) | ✓ | | |
| Inertia and Tailwind v4 with Svelte 5 + shadcn-svelte, or React 19 + shadcn/ui | ✓ | ✓ | |
| Single binary, Dockerfile, CI workflow | ✓ | ✓ | ✓ |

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

## dashboard

Everything. The sidebar comes from the database and each access level sees its own menu. The admin screens (users, access levels, sidebar menus) open only for access levels of 50 (`models.AdminLevel`) and up; new sign-ups get the `user` level. The analytics page is demo data built from the [Loopo components](../theming/#components), ready to swap for yours.

## barebone

Auth and the app shell with an empty dashboard page. Pick this when you want the design system but your own screens. The Loopo components are all there to use.

## api

Go only: no `package.json`, no Vite, no Svelte or React. `/` returns a small JSON index and every endpoint lives in `routes/api.go`. See [API auth](../api-auth/).
