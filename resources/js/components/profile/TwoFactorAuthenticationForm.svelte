<script lang="ts">
    import { Form, page } from '@inertiajs/svelte';

    import ConfirmPasswordDialog from '@/components/profile/ConfirmPasswordDialog.svelte';
    import ProfileSection from '@/components/profile/ProfileSection.svelte';
    import { Badge } from '@/components/ui/badge';
    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import type { TwoFactorState } from '@/types/user';

    let { twoFactor }: { twoFactor: TwoFactorState } = $props();

    let enabling = $state(false);
    let disabling = $state(false);
    let regenerating = $state(false);

    // The server keeps only hashes, so the codes appear once, right after
    // they are made.
    const recoveryCodes = $derived(
        Array.isArray(page.flash?.recoveryCodes) ? (page.flash.recoveryCodes as string[]) : [],
    );
</script>

<ProfileSection
    title="Two-factor authentication"
    description="Ask for a code from an authenticator app, as well as your password, when you sign in."
>
    <div class="flex flex-col gap-5">
        <div class="flex items-center gap-2">
            {#if twoFactor.enabled}
                <Badge>On</Badge>
                <span class="text-sm text-muted-foreground">Sign-ins ask for a code from your app.</span>
            {:else if twoFactor.pending}
                <Badge variant="secondary">Finish setting up</Badge>
            {:else}
                <Badge variant="outline">Off</Badge>
                <span class="text-sm text-muted-foreground">Sign-ins ask only for your password.</span>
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
                    destructive={false}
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
                        <Button type="button" variant="ghost" onclick={() => (disabling = true)}>Cancel</Button>
                    {/snippet}
                </Form>
            </div>
        {/if}

        {#if recoveryCodes.length}
            <div class="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-4">
                <p class="text-sm font-medium">Your recovery codes</p>
                <p class="text-xs text-muted-foreground">
                    Store them in your password manager now. Each one signs you in once if you lose your phone, and they
                    won't be shown again.
                </p>
                <ul class="grid grid-cols-2 gap-1 font-mono text-sm">
                    {#each recoveryCodes as code (code)}<li>{code}</li>{/each}
                </ul>
            </div>
        {/if}

        <div class="flex flex-wrap gap-2">
            {#if twoFactor.enabled}
                <Button variant="outline" onclick={() => (regenerating = true)}>New recovery codes</Button>
                <Button variant="destructive" onclick={() => (disabling = true)}>Turn off</Button>
            {:else if !twoFactor.pending}
                <Button onclick={() => (enabling = true)}>Turn on</Button>
            {/if}
        </div>
    </div>
</ProfileSection>

<ConfirmPasswordDialog
    bind:open={enabling}
    title="Turn on two-factor authentication"
    description="Enter your password to continue."
    action="/user/two-factor-authentication"
    method="post"
    destructive={false}
    confirmLabel="Continue"
    processingLabel="Checking…"
/>
<ConfirmPasswordDialog
    bind:open={regenerating}
    title="Make new recovery codes"
    description="Your old recovery codes stop working. Enter your password to continue."
    action="/user/two-factor-recovery-codes"
    method="post"
    destructive={false}
    confirmLabel="Make new codes"
    processingLabel="Making codes…"
/>
<ConfirmPasswordDialog
    bind:open={disabling}
    title="Turn off two-factor authentication"
    description="Sign-ins will ask only for your password. Enter your password to continue."
    action="/user/two-factor-authentication"
    method="delete"
    confirmLabel="Turn off"
    processingLabel="Turning off…"
/>
