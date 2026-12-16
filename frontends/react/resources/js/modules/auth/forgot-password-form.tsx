import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { submitTo, useZodForm } from '@/lib/form';
import { forgotPasswordSchema } from '@/modules/auth/forgot-password.schema';

export function ForgotPasswordForm() {
    const form = useZodForm(forgotPasswordSchema, { defaultValues: { email: '' } });
    const { errors, isSubmitting } = form.formState;

    return (
        <form
            onSubmit={form.handleSubmit(submitTo(form, 'post', '/forgot-password'))}
            noValidate
            className="flex flex-col gap-5"
        >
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

            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Sending link…' : 'Email password reset link'}
            </Button>
        </form>
    );
}
