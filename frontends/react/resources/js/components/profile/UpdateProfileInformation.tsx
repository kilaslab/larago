import { Link } from '@inertiajs/react'; // @lgs verification
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { submitTo, useZodForm } from '@/lib/form';
import type { User } from '@/types/user';

import ProfileSection from './ProfileSection';

const schema = z.object({
    name: z.string().trim().min(1, 'The name field is required.').max(255),
    email: z
        .string()
        .min(1, 'The email field is required.')
        .pipe(z.email('The email field must be a valid email address.')),
});

export default function UpdateProfileInformation({ user }: { user: User }) {
    const form = useZodForm(schema, { defaultValues: { name: user.name, email: user.email } });
    const { errors, isSubmitting } = form.formState;

    return (
        <ProfileSection
            title="Profile information"
            description="Update your name and the email address you sign in with."
        >
            <form
                onSubmit={form.handleSubmit(submitTo(form, 'put', '/user/profile-information'))}
                noValidate
                className="flex flex-col gap-5"
            >
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="name">Name</Label>
                    <Input
                        id="name"
                        type="text"
                        required
                        autoComplete="name"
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
                        aria-invalid={Boolean(errors.email)}
                        className="h-9"
                        {...form.register('email')}
                    />
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                    {/* @lgs-if verification */}
                    {user.email_verified_at === null && (
                        <p className="text-xs text-fu-muted">
                            Your email address is not verified.{' '}
                            <Link
                                href="/email/verification-notification"
                                method="post"
                                as="button"
                                preserveScroll
                                className="font-medium text-fu-accent-text hover:underline"
                            >
                                Send the link again
                            </Link>
                        </p>
                    )}
                    {/* @lgs-end */}
                </div>

                <div className="flex justify-end border-t border-border pt-5">
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? 'Saving...' : 'Save'}
                    </Button>
                </div>
            </form>
        </ProfileSection>
    );
}
