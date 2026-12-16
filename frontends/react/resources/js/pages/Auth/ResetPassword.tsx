import { Link } from '@inertiajs/react';
import { z } from 'zod';

import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/AuthLayout';
import { submitTo, useZodForm } from '@/lib/form';
import { cn } from '@/lib/utils';

const schema = z
    .object({
        token: z.string().min(1, 'The token field is required.'),
        email: z
            .string()
            .min(1, 'The email field is required.')
            .pipe(z.email('The email field must be a valid email address.')),
        password: z
            .string()
            .min(1, 'The password field is required.')
            .min(8, 'The password field must be at least 8 characters.'),
        password_confirmation: z.string(),
    })
    .refine((data) => data.password === data.password_confirmation, {
        message: 'The password confirmation does not match.',
        path: ['password_confirmation'],
    });

export default function ResetPassword({ token, email, valid }: { token: string; email: string; valid: boolean }) {
    const form = useZodForm(schema, {
        defaultValues: { token, email, password: '', password_confirmation: '' },
    });
    const { errors, isSubmitting } = form.formState;

    if (!valid) {
        return (
            <AuthLayout
                heading="Reset link invalid or expired"
                description="This password reset link is no longer valid"
            >
                <div className="flex flex-col gap-4 text-center">
                    <p className="text-sm text-muted-foreground">
                        Please request a new password reset link to continue.
                    </p>
                    <Link href="/forgot-password" className={cn(buttonVariants(), 'w-full')}>
                        Request new reset link
                    </Link>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout heading="Set a new password" description="Choose a strong password for your account">
            <form
                onSubmit={form.handleSubmit(submitTo(form, 'post', '/reset-password'))}
                noValidate
                className="flex flex-col gap-5"
            >
                <input type="hidden" {...form.register('token')} />

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                        id="email"
                        type="email"
                        required
                        readOnly
                        autoComplete="username"
                        aria-invalid={Boolean(errors.email)}
                        className="h-9 bg-muted/50 text-muted-foreground"
                        {...form.register('email')}
                    />
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="password">New Password</Label>
                    <Input
                        id="password"
                        type="password"
                        required
                        autoFocus
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Minimum 8 characters"
                        aria-invalid={Boolean(errors.password)}
                        className="h-9"
                        {...form.register('password')}
                    />
                    {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="password_confirmation">Confirm New Password</Label>
                    <Input
                        id="password_confirmation"
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Re-enter your new password"
                        aria-invalid={Boolean(errors.password_confirmation)}
                        className="h-9"
                        {...form.register('password_confirmation')}
                    />
                    {errors.password_confirmation && (
                        <p className="text-xs text-destructive">{errors.password_confirmation.message}</p>
                    )}
                </div>

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? 'Resetting password...' : 'Reset password'}
                </Button>
            </form>
        </AuthLayout>
    );
}
