<script lang="ts">
    import { Link } from '@inertiajs/svelte';

    import AuthLayout from '@/layouts/auth-layout.svelte';
    import VerifyEmailNotice from '@/modules/email-verification/verify-email-notice.svelte';

    let { email }: { email: string } = $props();
</script>

<AuthLayout heading="Verify your email" description="Open the link we sent you to finish setting up your account">
    <VerifyEmailNotice {email} />

    {#snippet footer()}
        Wrong address?
        <Link href="/user/profile" class="font-medium text-fu-accent-text hover:underline">Change it</Link>
        or
        <Link href="/logout" method="post" as="button" class="font-medium text-fu-accent-text hover:underline">
            sign out
        </Link>
    {/snippet}
</AuthLayout>
