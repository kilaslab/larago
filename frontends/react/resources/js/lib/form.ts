import { zodResolver } from '@hookform/resolvers/zod';
import { router } from '@inertiajs/react';
import { type FieldValues, type Path, useForm, type UseFormProps, type UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';

type Method = 'post' | 'put' | 'patch' | 'delete';
type VisitOptions = NonNullable<Parameters<typeof router.visit>[1]>;

/**
 * react-hook-form with a zod schema. The schema runs in the browser first; the
 * Go handler still validates, and its errors come back through submitTo().
 */
export function useZodForm<Schema extends z.ZodType<FieldValues, FieldValues>>(
    schema: Schema,
    options?: Omit<UseFormProps<z.input<Schema>, unknown, z.output<Schema>>, 'resolver'>,
) {
    return useForm<z.input<Schema>, unknown, z.output<Schema>>({
        ...options,
        resolver: zodResolver(schema),
    });
}

/**
 * Builds a handleSubmit callback that sends the valid data with Inertia.
 *
 * Server validation errors are mapped onto the form: a key that matches a field
 * lands on that field, any other key (like `credentials`) lands on
 * `errors.root.<key>`. The returned promise resolves when the visit finishes,
 * so `formState.isSubmitting` stays true while the request is in flight.
 */
export function submitTo<Input extends FieldValues, Output extends FieldValues>(
    form: UseFormReturn<Input, unknown, Output>,
    method: Method,
    url: string,
    options: Omit<VisitOptions, 'method' | 'data'> & {
        transform?: (data: Output) => Record<string, unknown>;
    } = {},
) {
    const { transform, onError, onFinish, ...visit } = options;

    return (data: Output) =>
        new Promise<void>((resolve) => {
            router.visit(url, {
                preserveScroll: true,
                // router.visit drops component state by default, which would wipe the
                // errors set below; keep it when the response carries errors.
                preserveState: 'errors',
                ...visit,
                method,
                data: (transform ? transform(data) : data) as VisitOptions['data'],
                onError: (errors) => {
                    const fields = form.getValues();
                    for (const [key, message] of Object.entries(errors)) {
                        const name = key in fields ? (key as Path<Input>) : (`root.${key}` as `root.${string}`);
                        form.setError(name, { type: 'server', message });
                    }
                    onError?.(errors);
                },
                onFinish: (finished) => {
                    resolve();
                    onFinish?.(finished);
                },
            });
        });
}
