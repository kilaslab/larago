---
name: inertia-frontend
description: Builds Inertia v3, Svelte 5, TypeScript, shadcn-svelte and Tailwind CSS v4 pages and forms in a Laravel for Go application. Use when creating or editing files under resources/js/, resources/css/, resources/views/, or wiring Inertia responses, page titles and shared props.
---

# Inertia Frontend (Svelte 5 + TypeScript + Vite)

Read `<docs>/inertia.md` and `<docs>/head.md` for the server side of Inertia: rendering, deferred props, flash data, error pages, SSR, titles and testing. Find `<docs>` with `.agents/skills/writing-laravel-go-apps/scripts/docs-path.sh`. For the client API (`@inertiajs/svelte`, `<Form>`, `useForm`, `router`, `page`), read https://inertiajs.com/docs/v3 and the types in `node_modules/@inertiajs/svelte/dist/*.d.ts`. Server examples on inertiajs.com are Laravel PHP, so always use the installed `<docs>` for the Go API.

## Layout

- `resources/js/app.ts` — Inertia client entry point. The `@inertiajs/vite` plugin finds the pages.
- `resources/js/pages/` — one page per `inertia.Render("Posts/Index", ...)`, at `resources/js/pages/Posts/Index.svelte`.
- `resources/js/pages/Error.svelte` — Inertia error page.
- `resources/js/layouts/` — `AppLayout.svelte` (sidebar, user menu, dark mode) and `AuthLayout.svelte`.
- `resources/js/components/ui/` — shadcn-svelte components. Add more with `npx shadcn-svelte@latest add <name>`, then run `npm run check:fix`.
- `resources/js/components/` — shared app components, such as `Pagination.svelte` and `ConfirmDeleteDialog.svelte`. `UserAvatar.svelte` shows a user's photo (`auth.user.profile_photo_url`) or their initials; `components/profile/` holds the cards of the profile page.
- `resources/js/lib/utils.ts` — `cn()` (clsx + tailwind-merge). `resources/js/types/` — shared types.
- `resources/views/app.html` — root HTML view. `resources/css/app.css` — Tailwind CSS v4 entry and theme tokens.
- `bootstrap/app.go` — `inertia.Middleware`, shared props (`share`) and the error page.

## Backend-to-frontend rules

- Render pages from `web` routes with `inertia.Render("Resource/Page", inertia.Props{...})`.
- Set the page title on the server with `head.Merge(r, head.Head{Title: "Users"})` before `inertia.Render`. The Svelte adapter has no `<Head>` component, and the Inertia head manager removes titles that `<svelte:head>` adds.
- Send only the props that the page needs. Keep `json:"-"` on secret model fields.
- Put shared props in the `share` function in `bootstrap/app.go`. The sidebar menus there are cached; call `ForgetActiveMenus` after any change to menus or access levels.
- For a one-time message after a form, call `inertia.Flash(r, "toast", "...")` before the redirect. The layouts show it with `useFlashToast()` from `@/lib/flash-toast.svelte`.
- Return `web.Redirect(...)` or `web.RedirectRoute(...)` after `POST`, `PUT`, `PATCH` and `DELETE`. Validation errors redirect back with errors on the form.

## Svelte 5, Inertia v3 and Tailwind v4 rules

- Use runes only: `$props`, `$state`, `$derived`, `$effect`, snippets and `onclick=` attributes. Do not use stores, `export let` or `on:click`.
- Type each page's `$props()` to match the Go `inertia.Props{...}`.
- `page` from `@inertiajs/svelte` is a reactive object (`page.props`, `page.url`, `page.flash`). Do not write `$page`.
- Use Inertia's `<Link>` for internal links, not `<a>`.
- Use `<Form>` from `@inertiajs/svelte` for forms, with `{#snippet children({ errors, processing })}`. Use `useForm` only when you need programmatic control. When a Bits UI control does not post a native named input, use `useForm` or add a hidden input.
- Handle the first `undefined` value of a deferred prop with a loading state.
- Put Tailwind CSS v4 tokens in `resources/css/app.css` with `@theme`. Do not add a `tailwind.config.js`.
- Dark mode uses `mode-watcher` (`setMode`, `mode.current`). The script in `app.html` sets the `dark` class before the first paint.
- If SSR is on, keep the first server and client renders the same.
- If a change does not show or you get a Vite manifest error, run `npm run build` or start `npm run dev`.

## Verification commands

```sh
npm run types:check   # svelte-check, fails on warnings
npm run check         # svelte-check, ESLint and Prettier check
npm run check:fix     # ESLint fix and Prettier write
npm run build         # production build into public/build
```
