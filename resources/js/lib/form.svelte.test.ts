import { flushSync } from 'svelte';
import { expect, test } from 'vitest';
import { z } from 'zod';

import { useZodForm } from '@/lib/form.svelte';

const schema = z.object({
    email: z.string().min(1, 'Enter your email address.'),
});

// useZodForm runs an $effect, so the test needs an effect root.
test('useZodForm shows the schema message on submit and clears it when the field changes', () => {
    const cleanup = $effect.root(() => {
        const form = useZodForm(schema, { email: '' });

        form.submitTo('post', '/login')();
        expect(form.errors.email).toBe('Enter your email address.');

        form.email = 'jane@example.com';
        flushSync();
        expect(form.errors.email).toBeUndefined();
        expect(form.validate()).toEqual({ email: 'jane@example.com' });
    });
    cleanup();
});
