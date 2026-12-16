<script lang="ts">
    import { Link } from '@inertiajs/svelte';

    import AuthLayout from '@/layouts/auth-layout.svelte';
    import RegisterForm from '@/modules/auth/register-form.svelte';
</script>

<AuthLayout heading="Create an account" description="Enter your details below to get started">
    <RegisterForm />

    {#snippet footer()}
        Already have an account?
        <Link href="/login" class="font-medium text-fu-accent-text hover:underline">Sign in</Link>
    {/snippet}
</AuthLayout>
