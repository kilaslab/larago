import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { z } from 'zod';

import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/AppLayout';
import { submitTo, useZodForm } from '@/lib/form';

const schema = z.object({
    name: z.string().min(1, 'Enter a name.').max(255, 'Use 255 characters or fewer.'),
    email: z
        .string()
        .min(1, 'Enter an email address.')
        .max(255, 'Use 255 characters or fewer.')
        .pipe(z.email('Enter a valid email address.')),
    password: z.string().min(1, 'Enter a password.').min(8, 'Use at least 8 characters.'),
});

export default function Create() {
    const form = useZodForm(schema, { defaultValues: { name: '', email: '', password: '' } });
    const { errors, isSubmitting } = form.formState;

    return (
        <AppLayout>
            <div className="mx-auto max-w-2xl">
                <div className="mb-6">
                    <Link
                        href="/users"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" />
                        Back to users
                    </Link>
                </div>

                <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
                    <div>
                        <h2 className="text-lg font-semibold tracking-tight">New user account</h2>
                    </div>

                    <form
                        onSubmit={form.handleSubmit(submitTo(form, 'post', '/users'))}
                        noValidate
                        className="mt-6 flex flex-col gap-5"
                    >
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="name">Full name</Label>
                            <Input
                                id="name"
                                type="text"
                                required
                                autoFocus
                                placeholder="e.g. Jane Doe"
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
                                placeholder="jane@example.com"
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
                                placeholder="Minimum 8 characters"
                                aria-invalid={Boolean(errors.password)}
                                className="h-9"
                                {...form.register('password')}
                            />
                            {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                        </div>

                        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                            <Link href="/users" className={buttonVariants({ variant: 'outline' })}>
                                Cancel
                            </Link>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? 'Creating…' : 'Create user'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
