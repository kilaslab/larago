import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { z } from 'zod';

import { useZodForm } from '@/lib/form';

afterEach(cleanup);

const schema = z.object({
    email: z.string().min(1, 'Enter your email address.'),
});

test('useZodForm puts the schema message on the field and clears it once the value is valid', async () => {
    const { result } = renderHook(() => useZodForm(schema, { defaultValues: { email: '' } }));

    await act(() => result.current.trigger());
    expect(result.current.getFieldState('email').error?.message).toBe('Enter your email address.');

    act(() => result.current.setValue('email', 'jane@example.com'));
    await act(() => result.current.trigger());
    expect(result.current.getFieldState('email').error).toBeUndefined();
});
