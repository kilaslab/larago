import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { submitTo, useZodForm } from '@/lib/form';
import { twoFactorChallengeSchema } from '@/modules/two-factor/two-factor.schema';

export function TwoFactorChallengeForm({
    recovery,
    onToggleRecovery,
}: {
    recovery: boolean;
    onToggleRecovery: () => void;
}) {
    const form = useZodForm(twoFactorChallengeSchema, { defaultValues: { code: '', recovery_code: '' } });
    const { errors, isSubmitting } = form.formState;

    function toggle() {
        form.reset();
        onToggleRecovery();
    }

    return (
        <form
            onSubmit={form.handleSubmit(submitTo(form, 'post', '/two-factor-challenge'))}
            noValidate
            className="flex flex-col gap-5"
        >
            {recovery ? (
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="recovery_code">Recovery code</Label>
                    <Input
                        id="recovery_code"
                        required
                        autoFocus
                        autoComplete="off"
                        aria-invalid={Boolean(errors.recovery_code)}
                        className="h-9 font-mono"
                        {...form.register('recovery_code')}
                    />
                    {errors.recovery_code && <p className="text-xs text-destructive">{errors.recovery_code.message}</p>}
                </div>
            ) : (
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="code">Code</Label>
                    <Input
                        id="code"
                        required
                        autoFocus
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        aria-invalid={Boolean(errors.code)}
                        className="h-9 tracking-widest"
                        {...form.register('code')}
                    />
                    {errors.code && <p className="text-xs text-destructive">{errors.code.message}</p>}
                </div>
            )}

            <Button type="submit" className="h-9 w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Checking…' : 'Sign in'}
            </Button>

            <button type="button" className="text-sm text-fu-accent-text hover:underline" onClick={toggle}>
                {recovery ? 'Use a code from your app' : 'Use a recovery code'}
            </button>
        </form>
    );
}
