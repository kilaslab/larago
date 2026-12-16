import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { z } from 'zod';

import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/AppLayout';
import { submitTo, useZodForm } from '@/lib/form';

const schema = z
    .object({
        current_password: z.string().min(1, 'The current password field is required.'),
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

const defaultValues = { current_password: '', password: '', password_confirmation: '' };

export default function ChangePassword() {
    const form = useZodForm(schema, { defaultValues });
    const { errors, isSubmitting } = form.formState;

    return (
        <AppLayout>
            <div className="mx-auto max-w-2xl">
                <div className="mb-6">
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" />
                        Back to Dashboard
                    </Link>
                </div>

                <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
                    <div>
                        <h2 className="text-lg font-semibold tracking-tight">Change Password</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Update your password using your current password. Other active sessions will be signed out.
                        </p>
                    </div>

                    <form
                        onSubmit={form.handleSubmit(
                            submitTo(form, 'put', '/change-password', { onSuccess: () => form.reset(defaultValues) }),
                        )}
                        noValidate
                        className="mt-6 flex flex-col gap-5"
                    >
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="current_password">Current Password</Label>
                            <Input
                                id="current_password"
                                type="password"
                                required
                                autoFocus
                                autoComplete="current-password"
                                placeholder="Enter your current password"
                                aria-invalid={Boolean(errors.current_password)}
                                className="h-9"
                                {...form.register('current_password')}
                            />
                            {errors.current_password && (
                                <p className="text-xs text-destructive">{errors.current_password.message}</p>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="password">New Password</Label>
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

                        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                            <Link href="/dashboard" className={buttonVariants({ variant: 'outline' })}>
                                Cancel
                            </Link>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? 'Updating...' : 'Update Password'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
