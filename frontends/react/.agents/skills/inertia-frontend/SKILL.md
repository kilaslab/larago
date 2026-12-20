---
name: inertia-frontend
description: Builds Inertia v3, React 19, TypeScript, shadcn/ui and Tailwind CSS v4 pages and forms in a Laravel for Go application. Use when creating or editing files under resources/js/, resources/css/, resources/views/, or wiring Inertia responses, page titles and shared props.
---

# Inertia Frontend (React 19 + TypeScript + Vite)

Read `<docs>/inertia.md` and `<docs>/head.md` for the server side of Inertia: rendering, deferred props, flash data, error pages, SSR, titles and testing. Find `<docs>` with `.agents/skills/writing-laravel-go-apps/scripts/docs-path.sh`. For the client API (`@inertiajs/react`, `<Form>`, `useForm`, `router`, `usePage`), read https://inertiajs.com/docs/v3 and the types in `node_modules/@inertiajs/react/types/*.d.ts`. Server examples on inertiajs.com are Laravel PHP, so always use the installed `<docs>` for the Go API.

## Layout

- `resources/js/app.tsx` — Inertia client entry point. The `@inertiajs/vite` plugin finds the pages.
- `resources/js/pages/` — one thin page per `inertia.Render("posts/index", ...)`, at `resources/js/pages/posts/index.tsx`, default export. A page takes the props, wraps the layout and renders a module component. Nothing else goes in a page.
- `resources/js/modules/<feature>/` — the components and functions of one feature, such as `modules/auth/login-form.tsx` or `modules/users/user-list.tsx`. Zod schemas go in their own `<subject>.schema.ts` file in the module (`modules/auth/register.schema.ts` exports `registerSchema`), never inline in a component. A module never imports another module: the installer can remove a feature folder, so shared pieces go in `components/` (for example `profile-section` and `confirm-password-dialog`). Import files directly; modules have no `index.ts`. A feature that the installer can leave out (two-factor, api-tokens, email-verification) has its own folder.
- `resources/js/pages/error.tsx` — Inertia error page.
- `resources/js/layouts/` — `app-layout.tsx` (sidebar, user menu, dark mode) and `auth-layout.tsx`. Pages wrap their content in one of them.
- `resources/js/components/ui/` — shadcn/ui components restyled to the Loopo tokens. See the `shadcn` skill.
- `resources/js/components/loopo/` — Loopo dashboard components (KPI cards, charts, badges). Import from `@/components/loopo`.
- `resources/js/components/` — shared app components, such as `pagination.tsx` and `confirm-delete-dialog.tsx`. `user-avatar.tsx` shows a user's photo (`auth.user.profile_photo_url`) or their initials. `modules/profile/` holds the cards of the profile page.
- File and folder names are kebab-case (`login-form.tsx`, `user-access-levels/`), like SvelteKit and shadcn. Component names in code stay PascalCase.
- `resources/js/lib/form.ts` — `useZodForm` and `submitTo` for forms (below). `resources/js/lib/utils.ts` — `cn()`.
- `resources/js/hooks/` — `useAppearance` (light/dark), `useFlashToast`. `resources/js/types/` — shared types.
- `resources/views/app.html` — root HTML view (`{{viteReactRefresh}}` and `{{vite ...}}`). `resources/css/app.css` — Tailwind CSS v4 entry and theme tokens.
- `bootstrap/app.go` — `inertia.Middleware`, shared props (`share`) and the error page.

## Backend-to-frontend rules

- Render pages from `web` routes with `inertia.Render("resource/page", inertia.Props{...})`. Page names are kebab-case paths under `resources/js/pages/`.
- Set the page title on the server with `head.Merge(r, head.Head{Title: "Users"})` before `inertia.Render`.
- Send only the props that the page needs. Keep `json:"-"` on secret model fields.
- Put shared props in the `share` function in `bootstrap/app.go`. The sidebar menus there are cached; call `ForgetActiveMenus` after any change to menus or access levels.
- For a one-time message after a form, call `inertia.Flash(r, "toast", "...")` before the redirect. The layouts show it with `useFlashToast()`.
- Return `web.Redirect(...)` or `web.RedirectRoute(...)` after `POST`, `PUT`, `PATCH` and `DELETE`. Validation errors redirect back with errors keyed by field name.

## Forms: react-hook-form + zod + Inertia

Every form uses a zod schema that mirrors the Go `validation.For` rules, so the browser catches mistakes first and the Go handler stays the source of truth.

```ts
// resources/js/modules/posts/post.schema.ts
import { z } from 'zod';

export const postSchema = z.object({
    title: z.string().trim().min(1, 'Enter a title.').max(255, 'Use 255 characters or fewer.'),
    body: z.string().max(5000, 'Use 5000 characters or fewer.'),
});
```

```tsx
// resources/js/modules/posts/create-post-form.tsx
import { submitTo, useZodForm } from '@/lib/form';
import { postSchema } from '@/modules/posts/post.schema';

export function CreatePostForm() {
    const form = useZodForm(postSchema, { defaultValues: { title: '', body: '' } });
    const { errors, isSubmitting } = form.formState;

    return (
        <form onSubmit={form.handleSubmit(submitTo(form, 'post', '/posts'))} noValidate>
            <Input {...form.register('title')} aria-invalid={Boolean(errors.title)} />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            <Button type="submit" disabled={isSubmitting}>Save</Button>
        </form>
    );
}
```

- `submitTo(form, method, url, options)` sends the data with `router.visit`, keeps `isSubmitting` true until the visit ends, puts each server error on its field, and puts errors for keys that are not fields (such as `credentials`) on `errors.root.<key>`. Use `transform` to drop or reshape fields, e.g. an empty optional password.
- For Radix controls (Select, Checkbox, RadioGroup) use react-hook-form's `Controller`. Read values with `useWatch`, not `watch()`, so the React Compiler lint rule passes.
- Send numbers as numbers (`register('level', { valueAsNumber: true })`) when the Go field is an `int`.
- Do not add TanStack Query: Inertia props and `router.reload({ only: [...] })` cover data loading. For JSON endpoints use `useHttp` from `@inertiajs/react`.

## React 19, Inertia v3 and Tailwind v4 rules

- Function components and hooks only. Type each page's props to match the Go `inertia.Props{...}`.
- `usePage()` gives `props`, `url` and `flash`. Cast shared props with `usePage().props as SharedProps` or a typed helper.
- Use Inertia's `<Link>` for internal links, not `<a>`. Use `<Head title>` only for client-side titles; the server title from `head.Merge` is the default.
- Follow `eslint-plugin-react-hooks` (React Compiler rules): no `setState` inside effects to sync props, no ref reads during render. Derive values during render instead.
- Handle the first `undefined` value of a deferred prop with a loading state.
- Put Tailwind CSS v4 tokens in `resources/css/app.css` with `@theme`. Do not add a `tailwind.config.js`.
- Dark mode uses `useAppearance` / `setAppearance` from `@/hooks/use-appearance`. The script in `app.html` sets the `dark` class before the first paint.
- If a change does not show or you get a Vite manifest error, run `npm run build` or start `npm run dev`.

<!-- @lgs-if ssr -->
## Server-side rendering

The app renders the first page load on a Node SSR server, then hydrates in the browser. `vite.config.ts` builds the server bundle with `inertia({ ssr: { host: '127.0.0.1' } })` and `ssr: { noExternal: true }`, so `bootstrap/ssr/app.js` runs without `node_modules`. Keep the host: the SSR server has no authentication and answers `/shutdown`.

- Every page and component runs once on the server, where there is no `window`, `document`, `localStorage` or `matchMedia`. Touch them only inside `useEffect`, or behind `typeof window !== 'undefined'`.
- Keep the first server render and the first browser render the same, or hydration fails. Do not render the current time, `Math.random()` or a locale- or time-zone-dependent date in that first render; format such values after mount, or send them formatted from Go.
- Read the theme with `useAppearance`: it gives `light` on the server and during hydration, then the stored value, so markup that depends on it stays in step.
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
- Name a component test `<name>.test.tsx`, such as `modules/auth/login-form.test.tsx`. Render the component with `render` from `@testing-library/react`, act with `fireEvent`, then find text with `screen`.
- Name a test of a hook or function `<name>.test.ts`, such as `lib/form.test.ts`. Run a hook with `renderHook`, and wrap updates in `act`.
- Call `afterEach(cleanup)` in each test file: the tests import from `vitest` and do not use globals, so Testing Library does not clean up by itself.
- Do not put a test in `pages/`: the Vite plugin loads every `.tsx` file there as a page. Test the module components instead.
<!-- @lgs-end -->
<!-- @lgs-if playwright -->
- Playwright runs the end-to-end tests in `tests/e2e/*.spec.ts` against the real Go app. `playwright.config.ts` builds the frontend, starts the SSR server when SSR is on, and starts the app on a fresh SQLite database. `tests/e2e/rendering.spec.ts` checks how the first page load arrives, that hydration keeps the server's elements and text (a production build logs nothing on a mismatch), and that the page logs no errors.
- Find elements by role and label (`getByRole`, `getByLabel`), as a user sees them.
<!-- @lgs-end -->

<!-- @lgs-end -->
## Verification commands

```sh
npm run types:check   # tsc --noEmit
npm run check         # tsc, ESLint and Prettier check
npm run check:fix     # ESLint fix and Prettier write
npm test              # Vitest unit and component tests # @lgs vitest
npm run test:e2e      # Playwright end-to-end tests # @lgs playwright
npm run build         # production build into public/build # @lgs !ssr
npm run build:ssr     # client and SSR bundles into public/build and bootstrap/ssr # @lgs ssr
```
