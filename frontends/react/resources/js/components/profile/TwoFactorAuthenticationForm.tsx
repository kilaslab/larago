import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';

import ConfirmPasswordDialog from '@/components/profile/ConfirmPasswordDialog';
import ProfileSection from '@/components/profile/ProfileSection';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { submitTo, useZodForm } from '@/lib/form';
import type { TwoFactorState } from '@/types/user';

const schema = z.object({ code: z.string().trim().min(1, 'Enter the code.') });

export default function TwoFactorAuthenticationForm({ twoFactor }: { twoFactor: TwoFactorState }) {
    const flash = usePage().flash as Record<string, unknown> | undefined;
    const [enabling, setEnabling] = useState(false);
    const [disabling, setDisabling] = useState(false);
    const [regenerating, setRegenerating] = useState(false);

    const form = useZodForm(schema, { defaultValues: { code: '' } });
    const { errors, isSubmitting } = form.formState;

    // The server keeps only hashes, so the codes appear once, right after they
    // are made.
    const recoveryCodes = Array.isArray(flash?.recoveryCodes) ? (flash.recoveryCodes as string[]) : [];

    async function copyCodes() {
        try {
            await navigator.clipboard.writeText(recoveryCodes.join('\n'));
            toast.success('Codes copied.');
        } catch {
            toast.error('Copy failed. Select the codes and copy them.');
        }
    }

    return (
        <>
            <ProfileSection
                title="Two-factor authentication"
                description="Require a code from an authenticator app when you sign in."
            >
                <div className="flex flex-col gap-5">
                    <div className="flex items-center gap-2">
                        {twoFactor.enabled ? (
                            <>
                                <Badge>On</Badge>
                            </>
                        ) : twoFactor.pending ? (
                            <Badge variant="secondary">Finish setting up</Badge>
                        ) : (
                            <>
                                <Badge variant="outline">Off</Badge>
                            </>
                        )}
                    </div>

                    {twoFactor.pending && twoFactor.setup && (
                        <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
                            <p className="text-sm">
                                Scan this QR code with an authenticator app such as 1Password, Google Authenticator or
                                Authy, then enter the 6-digit code it shows.
                            </p>
                            <img
                                src={twoFactor.setup.qrCode}
                                alt="QR code for your authenticator app"
                                className="size-44 rounded-md bg-white p-2"
                            />
                            <p className="text-xs text-muted-foreground">
                                Can&apos;t scan it? Enter this key instead:{' '}
                                <code className="font-mono text-foreground">{twoFactor.setup.secret}</code>
                            </p>
                            <form
                                onSubmit={form.handleSubmit(
                                    submitTo(form, 'post', '/user/confirmed-two-factor-authentication'),
                                )}
                                noValidate
                                className="flex flex-col gap-3 sm:flex-row sm:items-end"
                            >
                                <div className="flex flex-col gap-1.5">
                                    <Label htmlFor="code">Code</Label>
                                    <Input
                                        id="code"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        required
                                        aria-invalid={Boolean(errors.code)}
                                        className="h-9 w-40"
                                        {...form.register('code')}
                                    />
                                    {errors.code && <p className="text-xs text-destructive">{errors.code.message}</p>}
                                </div>
                                <Button type="submit" disabled={isSubmitting}>
                                    Confirm
                                </Button>
                                <Button type="button" variant="ghost" onClick={() => setDisabling(true)}>
                                    Cancel setup
                                </Button>
                            </form>
                        </div>
                    )}

                    {recoveryCodes.length > 0 && (
                        <div className="flex flex-col gap-3 rounded-lg border-2 border-border bg-muted/40 p-4">
                            <p className="text-sm font-medium">Your recovery codes</p>
                            <p className="text-xs text-muted-foreground">
                                Store them in your password manager now. Each one signs you in once if you lose your
                                phone, and they won&apos;t be shown again.
                            </p>
                            <ul className="grid grid-cols-2 gap-1 font-mono text-base">
                                {recoveryCodes.map((code) => (
                                    <li key={code}>{code}</li>
                                ))}
                            </ul>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="self-start"
                                onClick={copyCodes}
                            >
                                Copy codes
                            </Button>
                        </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                        {twoFactor.enabled ? (
                            <>
                                <Button variant="outline" onClick={() => setRegenerating(true)}>
                                    Replace recovery codes
                                </Button>
                                <Button variant="destructive" onClick={() => setDisabling(true)}>
                                    Turn off
                                </Button>
                            </>
                        ) : (
                            !twoFactor.pending && <Button onClick={() => setEnabling(true)}>Turn on</Button>
                        )}
                    </div>
                </div>
            </ProfileSection>

            <ConfirmPasswordDialog
                open={enabling}
                onOpenChange={setEnabling}
                title="Turn on two-factor authentication"
                description="Enter your password to continue."
                action="/user/two-factor-authentication"
                method="post"
                destructive={false}
                confirmLabel="Continue"
                processingLabel="Checking…"
            />
            <ConfirmPasswordDialog
                open={regenerating}
                onOpenChange={setRegenerating}
                title="Replace recovery codes"
                description="Your old recovery codes stop working. Enter your password to continue."
                action="/user/two-factor-recovery-codes"
                method="post"
                destructive={false}
                confirmLabel="Replace codes"
                processingLabel="Replacing…"
            />
            <ConfirmPasswordDialog
                open={disabling}
                onOpenChange={setDisabling}
                title={twoFactor.pending ? 'Cancel setup?' : 'Turn off two-factor authentication'}
                description="Sign-ins will ask only for your password. Enter your password to continue."
                action="/user/two-factor-authentication"
                method="delete"
                confirmLabel={twoFactor.pending ? 'Cancel setup' : 'Turn off'}
                processingLabel={twoFactor.pending ? 'Canceling…' : 'Turning off…'}
            />
        </>
    );
}
