import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { submitTo, useZodForm } from '@/lib/form';
import { resetPasswordSchema } from '@/modules/auth/reset-password.schema';

export function ResetPasswordForm({ token, email }: { token: string; email: string }) {
    const form = useZodForm(resetPasswordSchema, {
        defaultValues: { token, email, password: '', password_confirmation: '' },
    });
    const { errors, isSubmitting } = form.formState;

    return (
        <form
            onSubmit={form.handleSubmit(submitTo(form, 'post', '/reset-password'))}
            noValidate
            className="flex flex-col gap-5"
        >
            <input type="hidden" {...form.register('token')} />

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="email">Email address</Label>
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
                <Label htmlFor="password">New password</Label>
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
                <Label htmlFor="password_confirmation">Confirm new password</Label>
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
                {isSubmitting ? 'Resetting password…' : 'Reset password'}
            </Button>
        </form>
    );
}
