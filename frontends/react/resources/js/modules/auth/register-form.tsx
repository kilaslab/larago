// @lgs-if terms
import { Controller } from 'react-hook-form';

// @lgs-end
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox'; // @lgs terms
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { submitTo, useZodForm } from '@/lib/form';
import { registerSchema } from '@/modules/auth/register.schema';

export function RegisterForm() {
    const form = useZodForm(registerSchema, {
        defaultValues: {
            name: '',
            email: '',
            password: '',
            password_confirmation: '',
            terms: false, // @lgs terms
        },
    });
    const { errors, isSubmitting } = form.formState;

    return (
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

            {/* @lgs-if terms */}
            <div className="flex flex-col gap-1.5">
                <div className="flex items-start gap-2.5">
                    <Controller
                        control={form.control}
                        name="terms"
                        render={({ field }) => (
                            <Checkbox
                                id="terms"
                                checked={field.value}
                                onCheckedChange={(checked) => field.onChange(checked === true)}
                                aria-invalid={Boolean(errors.terms)}
                                className="mt-0.5"
                            />
                        )}
                    />
                    <Label htmlFor="terms" className="inline font-normal leading-normal">
                        I agree to the{' '}
                        <a href="/terms-of-service" target="_blank" className="text-fu-accent-text underline">
                            Terms of Service
                        </a>{' '}
                        and{' '}
                        <a href="/privacy-policy" target="_blank" className="text-fu-accent-text underline">
                            Privacy Policy
                        </a>
                    </Label>
                </div>
                {errors.terms && <p className="text-xs text-destructive">{errors.terms.message}</p>}
            </div>
            {/* @lgs-end */}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Creating account…' : 'Create account'}
            </Button>
        </form>
    );
}
