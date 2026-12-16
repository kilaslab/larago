import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { submitTo, useZodForm } from '@/lib/form';

import ProfileSection from './ProfileSection';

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

export default function UpdatePassword() {
    const form = useZodForm(schema, { defaultValues });
    const { errors, isSubmitting } = form.formState;

    return (
        <ProfileSection
            title="Update password"
            description="Use a long, unique password. Your other browsers are signed out when it changes."
        >
            <form
                onSubmit={form.handleSubmit(
                    submitTo(form, 'put', '/user/password', { onSuccess: () => form.reset(defaultValues) }),
                )}
                noValidate
                className="flex flex-col gap-5"
            >
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="current_password">Current password</Label>
                    <Input
                        id="current_password"
                        type="password"
                        required
                        autoComplete="current-password"
                        aria-invalid={Boolean(errors.current_password)}
                        className="h-9"
                        {...form.register('current_password')}
                    />
                    {errors.current_password && (
                        <p className="text-xs text-destructive">{errors.current_password.message}</p>
                    )}
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="password">New password</Label>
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
                    <Label htmlFor="password_confirmation">Confirm new password</Label>
                    <Input
                        id="password_confirmation"
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        aria-invalid={Boolean(errors.password_confirmation)}
                        className="h-9"
                        {...form.register('password_confirmation')}
                    />
                    {errors.password_confirmation && (
                        <p className="text-xs text-destructive">{errors.password_confirmation.message}</p>
                    )}
                </div>

                <div className="flex justify-end border-t border-border pt-5">
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? 'Updating...' : 'Update password'}
                    </Button>
                </div>
            </form>
        </ProfileSection>
    );
}
