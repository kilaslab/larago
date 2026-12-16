import { Link } from '@inertiajs/react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/AuthLayout';
import { submitTo, useZodForm } from '@/lib/form';

const schema = z.object({
    email: z
        .string()
        .min(1, 'The email field is required.')
        .pipe(z.email('The email field must be a valid email address.')),
});

export default function ForgotPassword() {
    const form = useZodForm(schema, { defaultValues: { email: '' } });
    const { errors, isSubmitting } = form.formState;

    return (
        <AuthLayout
            heading="Reset your password"
            description="Enter your email address and we will send you a reset link"
            footer={
                <>
                    Remember your password?{' '}
                    <Link href="/login" className="font-medium text-fu-accent-text hover:underline">
                        Back to sign in
                    </Link>
                </>
            }
        >
            <form
                onSubmit={form.handleSubmit(submitTo(form, 'post', '/forgot-password'))}
                noValidate
                className="flex flex-col gap-5"
            >
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                        id="email"
                        type="email"
                        required
                        autoFocus
                        autoComplete="username"
                        placeholder="you@example.com"
                        aria-invalid={Boolean(errors.email)}
                        className="h-9"
                        {...form.register('email')}
                    />
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? 'Sending link...' : 'Email password reset link'}
                </Button>
            </form>
        </AuthLayout>
    );
}
