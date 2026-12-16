---
name: inertia-frontend
description: Builds Inertia v3, React 19, TypeScript, shadcn/ui and Tailwind CSS v4 pages and forms in a Laravel for Go application. Use when creating or editing files under resources/js/, resources/css/, resources/views/, or wiring Inertia responses, page titles and shared props.
---

# Inertia Frontend (React 19 + TypeScript + Vite)

Read `<docs>/inertia.md` and `<docs>/head.md` for the server side of Inertia: rendering, deferred props, flash data, error pages, SSR, titles and testing. Find `<docs>` with `.agents/skills/writing-laravel-go-apps/scripts/docs-path.sh`. For the client API (`@inertiajs/react`, `<Form>`, `useForm`, `router`, `usePage`), read https://inertiajs.com/docs/v3 and the types in `node_modules/@inertiajs/react/types/*.d.ts`. Server examples on inertiajs.com are Laravel PHP, so always use the installed `<docs>` for the Go API.

## Layout

- `resources/js/app.tsx` — Inertia client entry point. The `@inertiajs/vite` plugin finds the pages.
- `resources/js/pages/` — one page per `inertia.Render("Posts/Index", ...)`, at `resources/js/pages/Posts/Index.tsx`, default export.
- `resources/js/pages/Error.tsx` — Inertia error page.
- `resources/js/layouts/` — `AppLayout.tsx` (sidebar, user menu, dark mode) and `AuthLayout.tsx`. Pages wrap their content in one of them.
- `resources/js/components/ui/` — shadcn/ui components restyled to the Loopo tokens. See the `shadcn` skill.
- `resources/js/components/loopo/` — Loopo dashboard components (KPI cards, charts, badges). Import from `@/components/loopo`.
- `resources/js/components/` — shared app components, such as `Pagination.tsx` and `ConfirmDeleteDialog.tsx`. `UserAvatar.tsx` shows a user's photo (`auth.user.profile_photo_url`) or their initials; `components/profile/` holds the cards of the profile page.
- `resources/js/lib/form.ts` — `useZodForm` and `submitTo` for forms (below). `resources/js/lib/utils.ts` — `cn()`.
- `resources/js/hooks/` — `useAppearance` (light/dark), `useFlashToast`. `resources/js/types/` — shared types.
- `resources/views/app.html` — root HTML view (`{{viteReactRefresh}}` and `{{vite ...}}`). `resources/css/app.css` — Tailwind CSS v4 entry and theme tokens.
- `bootstrap/app.go` — `inertia.Middleware`, shared props (`share`) and the error page.

## Backend-to-frontend rules

- Render pages from `web` routes with `inertia.Render("Resource/Page", inertia.Props{...})`.
- Set the page title on the server with `head.Merge(r, head.Head{Title: "Users"})` before `inertia.Render`.
- Send only the props that the page needs. Keep `json:"-"` on secret model fields.
- Put shared props in the `share` function in `bootstrap/app.go`. The sidebar menus there are cached; call `ForgetActiveMenus` after any change to menus or access levels.
- For a one-time message after a form, call `inertia.Flash(r, "toast", "...")` before the redirect. The layouts show it with `useFlashToast()`.
- Return `web.Redirect(...)` or `web.RedirectRoute(...)` after `POST`, `PUT`, `PATCH` and `DELETE`. Validation errors redirect back with errors keyed by field name.

## Forms: react-hook-form + zod + Inertia

Every form uses a zod schema that mirrors the Go `validation.For` rules, so the browser catches mistakes first and the Go handler stays the source of truth.

```tsx
import { z } from 'zod';

import { submitTo, useZodForm } from '@/lib/form';

const schema = z.object({
    title: z.string().trim().min(1, 'The title field is required.').max(255),
    body: z.string().max(5000),
});

export default function Create() {
    const form = useZodForm(schema, { defaultValues: { title: '', body: '' } });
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

## Verification commands

```sh
npm run types:check   # tsc --noEmit
npm run check         # tsc, ESLint and Prettier check
npm run check:fix     # ESLint fix and Prettier write
npm run build         # production build into public/build
```
