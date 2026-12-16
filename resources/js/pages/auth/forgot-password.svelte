<script lang="ts">
    import { Link } from '@inertiajs/svelte';

    import AuthLayout from '@/layouts/auth-layout.svelte';
    import ForgotPasswordForm from '@/modules/auth/forgot-password-form.svelte';
</script>

<AuthLayout heading="Reset your password" description="Enter your email address and we will send you a reset link">
    <ForgotPasswordForm />

    {#snippet footer()}
        Remember your password?
        <Link href="/login" class="font-medium text-fu-accent-text hover:underline">Back to sign in</Link>
    {/snippet}
</AuthLayout>
