---
name: inertia-frontend
description: Builds Inertia v3, Svelte 5, TypeScript, shadcn-svelte and Tailwind CSS v4 pages and forms in a Laravel for Go application. Use when creating or editing files under resources/js/, resources/css/, resources/views/, or wiring Inertia responses, page titles and shared props.
---

# Inertia Frontend (Svelte 5 + TypeScript + Vite)

Read `<docs>/inertia.md` and `<docs>/head.md` for the server side of Inertia: rendering, deferred props, flash data, error pages, SSR, titles and testing. Find `<docs>` with `.agents/skills/writing-laravel-go-apps/scripts/docs-path.sh`. For the client API (`@inertiajs/svelte`, `useForm`, `router`, `page`), read https://inertiajs.com/docs/v3 and the types in `node_modules/@inertiajs/svelte/dist/*.d.ts`. Server examples on inertiajs.com are Laravel PHP, so always use the installed `<docs>` for the Go API.

## Layout

- `resources/js/app.ts` — Inertia client entry point. The `@inertiajs/vite` plugin finds the pages.
- `resources/js/pages/` — one thin page per `inertia.Render("posts/index", ...)`, at `resources/js/pages/posts/index.svelte`. A page takes the props, wraps the layout and renders a module component. Nothing else goes in a page.
- `resources/js/modules/<feature>/` — the components and functions of one feature, such as `modules/auth/login-form.svelte` or `modules/users/user-list.svelte`. Zod schemas go in their own `<subject>.schema.ts` file in the module (`modules/auth/register.schema.ts` exports `registerSchema`), never inline in a component. A module never imports another module: the installer can remove a feature folder, so shared pieces go in `components/` (for example `profile-section` and `confirm-password-dialog`). Import files directly; modules have no `index.ts`. A feature that the installer can leave out (two-factor, api-tokens, email-verification) has its own folder.
- `resources/js/pages/error.svelte` — Inertia error page.
- `resources/js/layouts/` — `app-layout.svelte` (sidebar, user menu, dark mode) and `auth-layout.svelte`.
- `resources/js/components/ui/` — shadcn-svelte components. Add more with `npx shadcn-svelte@latest add <name>`, then run `npm run check:fix`.
- `resources/js/components/` — shared app components, such as `pagination.svelte` and `confirm-delete-dialog.svelte`. `user-avatar.svelte` shows a user's photo (`auth.user.profile_photo_url`) or their initials. `modules/profile/` holds the cards of the profile page.
- File and folder names are kebab-case (`login-form.svelte`, `user-access-levels/`), like SvelteKit and shadcn. Component names in code stay PascalCase.
- `resources/js/lib/form.svelte.ts` — `useZodForm(schema, data)` for forms (below). `resources/js/lib/utils.ts` — `cn()` (clsx + tailwind-merge). `resources/js/types/` — shared types.
- `resources/views/app.html` — root HTML view. `resources/css/app.css` — Tailwind CSS v4 entry and theme tokens.
- `bootstrap/app.go` — `inertia.Middleware`, shared props (`share`) and the error page.

## Backend-to-frontend rules

- Render pages from `web` routes with `inertia.Render("resource/page", inertia.Props{...})`. Page names are kebab-case paths under `resources/js/pages/`.
- Set the page title on the server with `head.Merge(r, head.Head{Title: "Users"})` before `inertia.Render`. The Svelte adapter has no `<Head>` component, and the Inertia head manager removes titles that `<svelte:head>` adds.
- Send only the props that the page needs. Keep `json:"-"` on secret model fields.
- Put shared props in the `share` function in `bootstrap/app.go`. The sidebar menus there are cached; call `ForgetActiveMenus` after any change to menus or access levels.
- For a one-time message after a form, call `inertia.Flash(r, "toast", "...")` before the redirect. The layouts show it with `useFlashToast()` from `@/lib/flash-toast.svelte`.
- Return `web.Redirect(...)` or `web.RedirectRoute(...)` after `POST`, `PUT`, `PATCH` and `DELETE`. Validation errors redirect back with errors on the form.

## Forms: zod + Inertia useForm

Every form uses a zod schema that mirrors the Go `validation.For` rules and their messages, so the browser catches mistakes first and the Go handler stays the source of truth.

```ts
// resources/js/modules/posts/post.schema.ts
import { z } from 'zod';

export const postSchema = z.object({
    title: z.string().trim().min(1, 'Enter a title.').max(255, 'Use 255 characters or fewer.'),
    body: z.string().max(5000, 'Use 5000 characters or fewer.'),
});
```

```svelte
<!-- resources/js/modules/posts/edit-post-form.svelte -->
<script lang="ts">
    import { useZodForm } from '@/lib/form.svelte';
    import { postSchema } from '@/modules/posts/post.schema';

    let { post }: { post: Post } = $props();

    // A plain object for a new record; a function when the values come from props.
    const form = useZodForm(postSchema, () => ({ title: post.title, body: post.body }));
</script>

<form onsubmit={form.submitTo('put', `/posts/${post.id}`)} novalidate>
    <Input bind:value={form.title} aria-invalid={Boolean(form.errors.title)} />
    {#if form.errors.title}<p class="text-xs text-destructive">{form.errors.title}</p>{/if}
    <Button type="submit" disabled={form.processing}>Save</Button>
</form>
```

- `useZodForm` returns Inertia's `useForm` object (fields, `errors`, `processing`, `reset`, ...) plus `submitTo` and `validate`. Bind inputs to the fields with `bind:value={form.title}`.
- `form.submitTo(method, url, options)` returns the `onsubmit` handler. It runs the schema, puts the first message for each field on `form.errors`, and sends the parsed data (after `.trim()`, `.toLowerCase()` and the like) only when it passes. After the first submit the schema runs again on every change.
- Server errors land on `form.errors` as usual, including keys that are not fields, such as `form.errors.credentials` on the login page.
- Use the `transform` option to drop or reshape fields, e.g. leave out an empty optional password: `form.submitTo('put', url, { transform: ({ password, ...data }) => (password ? { ...data, password } : data) })`.
- For Bits UI controls (Select, Checkbox) set the field in `onValueChange` / `onCheckedChange`. Numbers bound to `<Input type="number">` arrive as numbers (or `null` when empty), so use `z.number()` with a message for the empty case.
- Do not add TanStack Query, Superforms or Formsnap: they need SvelteKit, and Inertia props and `router.reload({ only: [...] })` cover data loading.

## Svelte 5, Inertia v3 and Tailwind v4 rules

- Use runes only: `$props`, `$state`, `$derived`, `$effect`, snippets and `onclick=` attributes. Do not use stores, `export let` or `on:click`.
- Type each page's `$props()` to match the Go `inertia.Props{...}`.
- `page` from `@inertiajs/svelte` is a reactive object (`page.props`, `page.url`, `page.flash`). Do not write `$page`.
- Use Inertia's `<Link>` for internal links, not `<a>`.
- Build new forms with `useZodForm` from `@/lib/form.svelte` (see Forms below), not `<Form>` or a bare `useForm`. The account pages (profile cards, two-factor, API tokens, email verification) still use `<Form>`; move one over when you change it.
- Handle the first `undefined` value of a deferred prop with a loading state.
- Put Tailwind CSS v4 tokens in `resources/css/app.css` with `@theme`. Do not add a `tailwind.config.js`.
- Dark mode uses `mode-watcher` (`setMode`, `mode.current`). The script in `app.html` sets the `dark` class before the first paint.
- If a change does not show or you get a Vite manifest error, run `npm run build` or start `npm run dev`.

<!-- @lgs-if ssr -->
## Server-side rendering

The app renders the first page load on a Node SSR server, then hydrates in the browser. `vite.config.ts` builds the server bundle with `inertia({ ssr: { host: '127.0.0.1' } })` and `ssr: { noExternal: true }`, so `bootstrap/ssr/app.js` runs without `node_modules`. Keep the host: the SSR server has no authentication and answers `/shutdown`.

- Every page and component runs once on the server, where there is no `window`, `document`, `localStorage` or `matchMedia`. Touch them only inside `onMount` or `$effect`, or behind `typeof window !== 'undefined'`.
- Keep the first server render and the first browser render the same, or hydration fails. Do not render the current time, `Math.random()` or a locale- or time-zone-dependent date in that first render; format such values after mount, or send them formatted from Go.
- `mode-watcher` and `app.html`'s inline script set the theme before hydration; keep theme reads in `mode.current`, not in markup that differs on the server.
- `npm run dev` renders through Vite (`/__inertia_ssr`), so the dev server shows SSR errors. In production, `npm run build:ssr` builds both bundles and `npm run ssr` starts the SSR server beside `./app`. Go reads `INERTIA_SSR` and `INERTIA_SSR_URL`; if the SSR server is down or fails, it logs the error and sends the page for the browser to render.
- To render one page only in the browser, call `inertia.WithoutSSR(r)` before `inertia.Render` in its handler.

<!-- @lgs-end -->
<!-- @lgs-if !ssr -->
## Client-side rendering

The browser renders every page (`inertia({ ssr: false })` in `vite.config.ts`, `INERTIA_SSR=false`), so the app ships as one Go binary with no Node at runtime. To turn on server-side rendering later, follow the SSR section of `<docs>/inertia.md`.

<!-- @lgs-end -->
<!-- @lgs-if vitest | playwright -->
## Tests

<!-- @lgs-if vitest -->
- Vitest runs the unit and component tests in jsdom (`vitest.config.ts`). Put each test next to its code.
- Name a component test `<name>.test.ts`, such as `modules/auth/login-form.test.ts`. Render the component with `render` from `@testing-library/svelte`, act with `fireEvent`, then find text with `screen`.
- Name a test of code that uses runes `<name>.svelte.test.ts`, such as `lib/form.svelte.test.ts`. Run code with `$effect` inside `$effect.root`, and call `flushSync()` before you check the result.
- Test the module components, not the thin pages in `pages/`.
<!-- @lgs-end -->
<!-- @lgs-if playwright -->
- Playwright runs the end-to-end tests in `tests/e2e/*.spec.ts` against the real Go app. `playwright.config.ts` builds the frontend, starts the SSR server when SSR is on, and starts the app on a fresh SQLite database. `tests/e2e/rendering.spec.ts` checks how the first page load arrives, that hydration keeps the server's elements and text (a production build logs nothing on a mismatch), and that the page logs no errors.
- Find elements by role and label (`getByRole`, `getByLabel`), as a user sees them.
<!-- @lgs-end -->

<!-- @lgs-end -->
## Verification commands

```sh
npm run types:check   # svelte-check, fails on warnings
npm run check         # svelte-check, ESLint and Prettier check
npm run check:fix     # ESLint fix and Prettier write
npm test              # Vitest unit and component tests # @lgs vitest
npm run test:e2e      # Playwright end-to-end tests # @lgs playwright
npm run build         # production build into public/build # @lgs !ssr
npm run build:ssr     # client and SSR bundles into public/build and bootstrap/ssr # @lgs ssr
```
