import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/AuthLayout';
import { submitTo, useZodForm } from '@/lib/form';

const schema = z.object({ code: z.string().trim(), recovery_code: z.string().trim() });

export default function TwoFactorChallenge() {
    const [recovery, setRecovery] = useState(false);
    const form = useZodForm(schema, { defaultValues: { code: '', recovery_code: '' } });
    const { errors, isSubmitting } = form.formState;

    function toggle() {
        form.reset();
        setRecovery(!recovery);
    }

    return (
        <AuthLayout
            heading="Two-factor authentication"
            description={
                recovery
                    ? 'Enter one of your recovery codes. Each code works once.'
                    : 'Enter the 6-digit code from your authenticator app.'
            }
            footer={
                <>
                    Not you?{' '}
                    <Link href="/login" className="font-medium text-fu-accent-text hover:underline">
                        Back to sign in
                    </Link>
                </>
            }
        >
            <form
                onSubmit={form.handleSubmit(submitTo(form, 'post', '/two-factor-challenge'))}
                noValidate
                className="flex flex-col gap-5"
            >
                {recovery ? (
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="recovery_code">Recovery code</Label>
                        <Input
                            id="recovery_code"
                            required
                            autoFocus
                            autoComplete="off"
                            aria-invalid={Boolean(errors.recovery_code)}
                            className="h-9 font-mono"
                            {...form.register('recovery_code')}
                        />
                        {errors.recovery_code && (
                            <p className="text-xs text-destructive">{errors.recovery_code.message}</p>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="code">Code</Label>
                        <Input
                            id="code"
                            required
                            autoFocus
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            aria-invalid={Boolean(errors.code)}
                            className="h-9 tracking-widest"
                            {...form.register('code')}
                        />
                        {errors.code && <p className="text-xs text-destructive">{errors.code.message}</p>}
                    </div>
                )}

                <Button type="submit" className="h-9 w-full" disabled={isSubmitting}>
                    {isSubmitting ? 'Checking...' : 'Sign in'}
                </Button>

                <button type="button" className="text-sm text-fu-accent-text hover:underline" onClick={toggle}>
                    {recovery ? 'Use a code from your app' : 'Use a recovery code'}
                </button>
            </form>
        </AuthLayout>
    );
}
