<script lang="ts">
    import { Link } from '@inertiajs/svelte';

    import AuthLayout from '@/layouts/auth-layout.svelte';
    import TwoFactorChallengeForm from '@/modules/two-factor/two-factor-challenge-form.svelte';

    let recovery = $state(false);
</script>

<AuthLayout
    heading="Two-factor authentication"
    description={recovery
        ? 'Enter one of your recovery codes. Each code works once.'
        : 'Enter the 6-digit code from your authenticator app.'}
>
    <TwoFactorChallengeForm bind:recovery />

    {#snippet footer()}
        Not you?
        <Link href="/login" class="font-medium text-fu-accent-text hover:underline">Back to sign in</Link>
    {/snippet}
</AuthLayout>
