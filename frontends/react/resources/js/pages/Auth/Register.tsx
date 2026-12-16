import { Link } from '@inertiajs/react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/AuthLayout';
import { submitTo, useZodForm } from '@/lib/form';

const schema = z
    .object({
        name: z.string().min(1, 'Enter your name.').max(255, 'Use 255 characters or fewer.'),
        email: z
            .string()
            .min(1, 'Enter your email address.')
            .max(255, 'Use 255 characters or fewer.')
            .pipe(z.email('Enter a valid email address.')),
        password: z.string().min(1, 'Enter a password.').min(8, 'Use at least 8 characters.'),
        password_confirmation: z.string(),
    })
    .refine((data) => data.password === data.password_confirmation, {
        message: 'Passwords do not match.',
        path: ['password_confirmation'],
    });

export default function Register() {
    const form = useZodForm(schema, {
        defaultValues: { name: '', email: '', password: '', password_confirmation: '' },
    });
    const { errors, isSubmitting } = form.formState;

    return (
        <AuthLayout
            heading="Create an account"
            description="Enter your details below to get started"
            footer={
                <>
                    Already have an account?{' '}
                    <Link href="/login" className="font-medium text-fu-accent-text hover:underline">
                        Sign in
                    </Link>
                </>
            }
        >
            <form
                onSubmit={form.handleSubmit(submitTo(form, 'post', '/register'))}
                noValidate
                className="flex flex-col gap-5"
            >
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="name">Full name</Label>
                    <Input
                        id="name"
                        type="text"
                        required
                        autoFocus
                        autoComplete="name"
                        placeholder="Jane Doe"
                        aria-invalid={Boolean(errors.name)}
                        className="h-9"
                        {...form.register('name')}
                    />
                    {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="email">Email address</Label>
                    <Input
                        id="email"
                        type="email"
                        required
                        autoComplete="username"
                        placeholder="you@example.com"
                        aria-invalid={Boolean(errors.email)}
                        className="h-9"
                        {...form.register('email')}
                    />
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="password">Password</Label>
                    <Input
                        id="password"
                        type="password"
                        required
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
                    <Label htmlFor="password_confirmation">Confirm password</Label>
                    <Input
                        id="password_confirmation"
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        aria-invalid={Boolean(errors.password_confirmation)}
                        className="h-9"
                        {...form.register('password_confirmation')}
                    />
                    {errors.password_confirmation && (
                        <p className="text-xs text-destructive">{errors.password_confirmation.message}</p>
                    )}
                </div>

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? 'Creating account…' : 'Create account'}
                </Button>
            </form>
        </AuthLayout>
    );
}
