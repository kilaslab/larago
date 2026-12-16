<script lang="ts">
    import { Link } from '@inertiajs/svelte';

    import AuthLayout from '@/layouts/auth-layout.svelte';
    import LoginForm from '@/modules/auth/login-form.svelte';
</script>

<AuthLayout heading="Welcome back" description="Sign in to your account to continue">
    <LoginForm />

    {#snippet footer()}
        Don't have an account?
        <Link href="/register" class="font-medium text-fu-accent-text hover:underline">Create an account</Link>
    {/snippet}
</AuthLayout>
