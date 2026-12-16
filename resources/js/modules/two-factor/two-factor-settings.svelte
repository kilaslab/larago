<script lang="ts">
    import { Form, page } from '@inertiajs/svelte';
    import { toast } from 'svelte-sonner';

    import ConfirmPasswordDialog from '@/components/confirm-password-dialog.svelte';
    import ProfileSection from '@/components/profile-section.svelte';
    import { Badge } from '@/components/ui/badge';
    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import type { TwoFactorState } from '@/types/user';

    let { twoFactor }: { twoFactor: TwoFactorState } = $props();

    let enableDialog = $state<ReturnType<typeof ConfirmPasswordDialog>>();
    let disableDialog = $state<ReturnType<typeof ConfirmPasswordDialog>>();
    let regenerateDialog = $state<ReturnType<typeof ConfirmPasswordDialog>>();

    // The server keeps only hashes, so the codes appear once, right after
    // they are made.
    const recoveryCodes = $derived(
        Array.isArray(page.flash?.recoveryCodes) ? (page.flash.recoveryCodes as string[]) : [],
    );

    async function copyCodes() {
        try {
            await navigator.clipboard.writeText(recoveryCodes.join('\n'));
            toast.success('Codes copied.');
        } catch {
            toast.error('Copy failed. Select the codes and copy them.');
        }
    }
</script>

<ProfileSection
    title="Two-factor authentication"
    description="Require a code from an authenticator app when you sign in."
>
    <div class="flex flex-col gap-5">
        <div class="flex items-center gap-2">
            {#if twoFactor.enabled}
                <Badge>On</Badge>
            {:else if twoFactor.pending}
                <Badge variant="secondary">Finish setting up</Badge>
            {:else}
                <Badge variant="outline">Off</Badge>
            {/if}
        </div>

        {#if twoFactor.pending && twoFactor.setup}
            <div class="flex flex-col gap-4 rounded-lg border border-border p-4">
                <p class="text-sm">
                    Scan this QR code with an authenticator app such as 1Password, Google Authenticator or Authy, then
                    enter the 6-digit code it shows.
                </p>
                <img
                    src={twoFactor.setup.qrCode}
                    alt="QR code for your authenticator app"
                    class="size-44 rounded-md bg-white p-2"
                />
                <p class="text-xs text-muted-foreground">
                    Can't scan it? Enter this key instead: <code class="font-mono text-foreground">
                        {twoFactor.setup.secret}
                    </code>
                </p>
                <Form
                    action="/user/confirmed-two-factor-authentication"
                    method="post"
                    options={{ preserveScroll: true }}
                    class="flex flex-col gap-3 sm:flex-row sm:items-end"
                >
                    {#snippet children({ errors, processing })}
                        <div class="flex flex-col gap-1.5">
                            <Label for="code">Code</Label>
                            <Input
                                id="code"
                                name="code"
                                inputmode="numeric"
                                autocomplete="one-time-code"
                                required
                                aria-invalid={Boolean(errors.code)}
                                class="h-9 w-40"
                            />
                            {#if errors.code}<p class="text-xs text-destructive">{errors.code}</p>{/if}
                        </div>
                        <Button type="submit" disabled={processing}>Confirm</Button>
                        <Button type="button" variant="ghost" onclick={() => disableDialog?.start()}>
                            Cancel setup
                        </Button>
                    {/snippet}
                </Form>
            </div>
        {/if}

        {#if recoveryCodes.length}
            <div class="flex flex-col gap-3 rounded-lg border-2 border-border bg-muted/40 p-4">
                <p class="text-sm font-medium">Your recovery codes</p>
                <p class="text-xs text-muted-foreground">
                    Store them in your password manager now. Each one signs you in once if you lose your phone, and they
                    won't be shown again.
                </p>
                <ul class="grid grid-cols-2 gap-1 font-mono text-base">
                    {#each recoveryCodes as code (code)}<li>{code}</li>{/each}
                </ul>
                <Button type="button" variant="outline" size="sm" class="self-start" onclick={copyCodes}>
                    Copy codes
                </Button>
            </div>
        {/if}

        <div class="flex flex-wrap gap-2">
            {#if twoFactor.enabled}
                <Button variant="outline" onclick={() => regenerateDialog?.start()}>Replace recovery codes</Button>
                <Button variant="destructive" onclick={() => disableDialog?.start()}>Turn off</Button>
            {:else if !twoFactor.pending}
                <Button onclick={() => enableDialog?.start()}>Turn on</Button>
            {/if}
        </div>
    </div>
</ProfileSection>

<ConfirmPasswordDialog
    bind:this={enableDialog}
    title="Turn on two-factor authentication"
    description="Enter your password to continue."
    action="/user/two-factor-authentication"
    confirmLabel="Continue"
    processingLabel="Checking…"
/>
<ConfirmPasswordDialog
    bind:this={regenerateDialog}
    title="Replace recovery codes"
    description="Your old recovery codes stop working. Enter your password to continue."
    action="/user/two-factor-recovery-codes"
    confirmLabel="Replace codes"
    processingLabel="Replacing…"
/>
<ConfirmPasswordDialog
    bind:this={disableDialog}
    title={twoFactor.pending ? 'Cancel setup?' : 'Turn off two-factor authentication'}
    description="Sign-ins will ask only for your password. Enter your password to continue."
    action="/user/two-factor-authentication"
    method="delete"
    destructive
    confirmLabel={twoFactor.pending ? 'Cancel setup' : 'Turn off'}
    processingLabel={twoFactor.pending ? 'Canceling…' : 'Turning off…'}
/>
