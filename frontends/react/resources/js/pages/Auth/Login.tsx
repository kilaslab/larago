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
    password: z.string().min(1, 'The password field is required.'),
});

export default function Login() {
    const form = useZodForm(schema, { defaultValues: { email: '', password: '' } });
    const { errors, isSubmitting } = form.formState;

    return (
        <AuthLayout
            heading="Welcome back"
            description="Sign in to your account to continue"
            footer={
                <>
                    Don&apos;t have an account?{' '}
                    <Link href="/register" className="font-medium text-fu-accent-text hover:underline">
                        Create an account
                    </Link>
                </>
            }
        >
            <form
                onSubmit={form.handleSubmit(submitTo(form, 'post', '/login'))}
                noValidate
                className="flex flex-col gap-5"
            >
                {errors.root?.credentials && (
                    <div
                        role="alert"
                        className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive"
                    >
                        {errors.root.credentials.message}
                    </div>
                )}

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="email">Email address</Label>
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

                <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password">Password</Label>
                        <Link
                            href="/forgot-password"
                            className="text-xs font-medium text-fu-accent-text hover:underline"
                        >
                            Forgot password?
                        </Link>
                    </div>
                    <Input
                        id="password"
                        type="password"
                        required
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        aria-invalid={Boolean(errors.password)}
                        className="h-9"
                        {...form.register('password')}
                    />
                    {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                </div>

                <Button type="submit" className="h-9 w-full" disabled={isSubmitting}>
                    {isSubmitting ? 'Signing in…' : 'Sign in'}
                </Button>
            </form>
        </AuthLayout>
    );
}
