import { type InertiaForm, useForm } from '@inertiajs/svelte';
import { untrack } from 'svelte';
import type { z } from 'zod';

type Data = Record<string, unknown>;
type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
// Taken from @inertiajs/svelte: @inertiajs/core is not a direct dependency, and pnpm hides it.
type UseFormSubmitOptions = NonNullable<Parameters<InertiaForm<Data>['post']>[1]>;

type SubmitOptions<Output> = UseFormSubmitOptions & {
    /** Reshape the parsed data before it is sent, e.g. drop an empty optional password. */
    transform?: (data: Output) => Data;
};

/**
 * Inertia's useForm with a zod schema in front of it.
 *
 * The schema runs in the browser before anything is sent. Once the form has been
 * submitted, it runs again on every change, so a fixed field loses its error
 * right away. The Go handler still validates; its errors land in `form.errors`
 * like any Inertia error, including keys that are not fields (`credentials`).
 *
 * ```svelte
 * const form = useZodForm(schema, { email: '', password: '' });
 * // or, with values from props: useZodForm(schema, () => ({ name: user.name }))
 *
 * <form onsubmit={form.submitTo('post', '/login')} novalidate>
 *     <Input bind:value={form.email} aria-invalid={Boolean(form.errors.email)} />
 *     {#if form.errors.email}<p class="text-xs text-destructive">{form.errors.email}</p>{/if}
 *     <Button type="submit" disabled={form.processing}>Sign in</Button>
 * </form>
 * ```
 */
export function useZodForm<Schema extends z.ZodType<Data, Data>>(
    schema: Schema,
    data: z.input<Schema> | (() => z.input<Schema>),
) {
    type Input = z.input<Schema>;
    type Output = z.output<Schema>;

    // Pass a function when the initial values come from props, like useForm(() => ({ ... })).
    const initial = typeof data === 'function' ? (data as () => Input)() : data;
    const form = useForm(() => initial as never) as unknown as InertiaForm<Input>;
    const fields = Object.keys(initial);
    let submitted = $state(false);
    // What each field held at the last check, and the schema message last put on each field.
    let seen: Record<string, string> = {};
    let schemaMessages: Record<string, string> = {};

    function snapshot(values: Data) {
        return Object.fromEntries(fields.map((field) => [field, JSON.stringify(values[field])]));
    }

    /**
     * Puts the schema's first message for each field on the form; returns the parsed data or null.
     * With `changed`, a server error stays on a field until that field changes.
     */
    function check(values: Data, changed?: string[]): Output | null {
        const result = schema.safeParse(values);
        const messages: Record<string, string> = {};
        if (!result.success) {
            for (const issue of result.error.issues) {
                const key = issue.path.length > 0 ? issue.path.join('.') : 'form';
                messages[key] ??= issue.message;
            }
        }
        // Clear the fields the schema owns and leave server-only keys (like `credentials`) alone.
        for (const field of fields) {
            if (messages[field] !== undefined || !(field in form.errors)) continue;
            const fromSchema = form.errors[field as never] === schemaMessages[field];
            if (!changed || changed.includes(field) || fromSchema) {
                form.clearErrors(field as never);
            }
        }
        for (const [key, message] of Object.entries(messages)) {
            form.setError(key as never, message);
        }
        schemaMessages = messages;
        return result.success ? (result.data as Output) : null;
    }

    $effect(() => {
        if (!submitted) return;
        const values = form.data() as Data;
        untrack(() => {
            const next = snapshot(values);
            const changed = fields.filter((field) => next[field] !== seen[field]);
            seen = next;
            check(values, changed);
        });
    });

    /** Runs the schema now and returns the parsed data, or null when a field is invalid. */
    function validate(): Output | null {
        return check(form.data() as Data);
    }

    /** Builds an onsubmit handler: validate, then send the parsed data with Inertia. */
    function submitTo(method: Method, url: string, options: SubmitOptions<Output> = {}) {
        const { transform, ...visit } = options;

        return (event?: Event) => {
            event?.preventDefault();
            submitted = true;
            seen = snapshot(form.data() as Data);
            const parsed = validate();
            if (parsed === null || form.processing) return;

            form.transform(() => (transform ? transform(parsed) : parsed) as Input);
            form.submit(method, url, { preserveScroll: true, ...visit });
        };
    }

    // Server errors can use keys that are not fields (like `credentials`), so errors is open-ended.
    return Object.assign(form, { validate, submitTo }) as typeof form & {
        errors: Partial<Record<string, string>>;
        validate: typeof validate;
        submitTo: typeof submitTo;
    };
}
