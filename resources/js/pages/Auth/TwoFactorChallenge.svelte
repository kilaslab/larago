<script lang="ts">
    import { Form, Link } from '@inertiajs/svelte';

    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AuthLayout from '@/layouts/AuthLayout.svelte';

    let recovery = $state(false);
</script>

<AuthLayout
    heading="Two-factor authentication"
    description={recovery
        ? 'Enter one of your recovery codes. Each code works once.'
        : 'Enter the 6-digit code from your authenticator app.'}
>
    <Form action="/two-factor-challenge" method="post" class="flex flex-col gap-5">
        {#snippet children({ errors, processing })}
            {#if recovery}
                <div class="flex flex-col gap-1.5">
                    <Label for="recovery_code">Recovery code</Label>
                    <Input
                        id="recovery_code"
                        name="recovery_code"
                        required
                        autofocus
                        autocomplete="off"
                        aria-invalid={Boolean(errors.recovery_code)}
                        class="h-9 font-mono"
                    />
                    {#if errors.recovery_code}<p class="text-xs text-destructive">{errors.recovery_code}</p>{/if}
                </div>
            {:else}
                <div class="flex flex-col gap-1.5">
                    <Label for="code">Code</Label>
                    <Input
                        id="code"
                        name="code"
                        required
                        autofocus
                        inputmode="numeric"
                        autocomplete="one-time-code"
                        aria-invalid={Boolean(errors.code)}
                        class="h-9 tracking-widest"
                    />
                    {#if errors.code}<p class="text-xs text-destructive">{errors.code}</p>{/if}
                </div>
            {/if}

            <Button type="submit" class="w-full" disabled={processing}>
                {processing ? 'Checking...' : 'Sign in'}
            </Button>

            <button
                type="button"
                class="text-sm text-fu-accent-text hover:underline"
                onclick={() => (recovery = !recovery)}
            >
                {recovery ? 'Use a code from your app' : 'Use a recovery code'}
            </button>
        {/snippet}
    </Form>

    {#snippet footer()}
        Not you?
        <Link href="/login" class="font-medium text-fu-accent-text hover:underline">Back to sign in</Link>
    {/snippet}
</AuthLayout>
