<script lang="ts">
    import AuthLayout from '@/layouts/auth-layout.svelte';
    import ResetLinkInvalid from '@/modules/auth/reset-link-invalid.svelte';
    import ResetPasswordForm from '@/modules/auth/reset-password-form.svelte';

    let { token, email, valid }: { token: string; email: string; valid: boolean } = $props();
</script>

{#if !valid}
    <AuthLayout heading="Reset link invalid or expired" description="This password reset link is no longer valid">
        <ResetLinkInvalid />
    </AuthLayout>
{:else}
    <AuthLayout heading="Set a new password" description="Choose a strong password for your account">
        <ResetPasswordForm {token} {email} />
    </AuthLayout>
{/if}
