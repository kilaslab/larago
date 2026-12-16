---
name: shadcn
description: Adds, composes and styles shadcn/ui components (React, Radix) and builds forms with the shadcn Field components, react-hook-form and zod. Use when working with components.json, resources/js/components/ui, a new form, or the shadcn CLI.
---

# shadcn/ui (React)

Components are source files in `resources/js/components/ui/`, restyled to the Loopo design tokens. Read `components.json` for the aliases: `@/components/ui`, `@/lib/utils`, `@/hooks`. Icons come from `lucide-react`.

## Adding components

```sh
npx shadcn@latest add <name>     # pnpm dlx shadcn@latest / bunx --bun shadcn@latest with pnpm or bun
npm run check:fix
```

- Check the list in `resources/js/components/ui/` first; most common components are already there and carry Loopo classes (`rounded-fu-md`, `border-fu-line`, `bg-fu-surface`, `shadow-fu-card`).
- A freshly added component uses plain shadcn tokens (`bg-background`, `border-input`). Those work, because `resources/css/app.css` maps them to the Loopo tokens, but match the look of the neighbouring components when you can.
- Never overwrite an existing component with `--overwrite` unless asked; the Loopo styling would be lost.
- Imports are named: `import { Button } from '@/components/ui/button'`, `import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'`.

## Styling rules

- Use `cn()` from `@/lib/utils` to merge classes. Pass `className`, never inline styles for colours.
- Use the theme tokens (`text-fu-ink`, `text-fu-muted`, `bg-fu-surface`, `text-destructive`, `bg-primary`) and never raw colours, so the five colour presets and dark mode keep working.
- `Button` has no default `type`: write `type="button"` or `type="submit"`. Use `asChild` to render a `Link` or `<a>` as a button.
- Variants live in `cva` definitions inside each component; add a variant there instead of repeating classes.

## Forms (Field + react-hook-form + zod)

- Build each form with `useZodForm(schema)` and `submitTo(form, method, url)` from `@/lib/form` (see the `inertia-frontend` skill). There is no `<Form>` wrapper component; use a plain `<form onSubmit={form.handleSubmit(...)} noValidate>`.
- Lay fields out with `Field`, `FieldLabel`, `FieldDescription`, `FieldError` and `FieldGroup` from `@/components/ui/field`, or the Label + Input + error `<p>` pattern the existing pages use. Set `aria-invalid` on the control when it has an error.
- Text inputs: `{...form.register('name')}`. Radix controls (Select, Checkbox, Switch, RadioGroup): wrap in `<Controller control={form.control} name="..." render={({ field }) => ...} />` and map `field.value` / `field.onChange` to `value` / `onValueChange` or `checked` / `onCheckedChange`.
- Show `form.formState.errors.<field>?.message`. Disable the submit button with `form.formState.isSubmitting`.
- Keep the zod schema next to the page unless two pages share it; mirror the Go rules and their messages.
