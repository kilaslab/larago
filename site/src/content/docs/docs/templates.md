---
title: Templates
description: What dashboard, barebone and api each include.
---

| | dashboard | barebone | api |
| --- | :---: | :---: | :---: |
| Session login, register, password reset | ✓ | ✓ | |
| Bearer token API auth (`/api/login`) | ✓ | ✓ | ✓ |
| Loopo app shell (sidebar, header, dark mode) | ✓ | ✓ | |
| Analytics dashboard with charts | ✓ | | |
| Users, access levels, sidebar menus (CRUD) | ✓ | | |
| Svelte 5, Inertia, Tailwind v4, shadcn-svelte | ✓ | ✓ | |
| Single binary, Dockerfile, CI workflow | ✓ | ✓ | ✓ |

## dashboard

Everything. The sidebar comes from the database and each access level sees its own menu. The analytics page is demo data built from the [Loopo components](../theming/#components), ready to swap for yours.

## barebone

Auth and the app shell with an empty dashboard page. Pick this when you want the design system but your own screens. The Loopo components are all there to use.

## api

Go only: no `package.json`, no Vite, no Svelte. `/` returns a small JSON index and every endpoint lives in `routes/api.go`. See [API auth](../api-auth/).
