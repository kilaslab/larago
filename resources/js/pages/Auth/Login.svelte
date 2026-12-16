<script lang="ts">
    import { Link } from '@inertiajs/svelte';
    import { z } from 'zod';

    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AuthLayout from '@/layouts/AuthLayout.svelte';
    import { useZodForm } from '@/lib/form.svelte';

    const schema = z.object({
        email: z
            .string()
            .min(1, 'The email field is required.')
            .pipe(z.email('The email field must be a valid email address.')),
        password: z.string().min(1, 'The password field is required.'),
    });

    const form = useZodForm(schema, { email: '', password: '' });
</script>

<AuthLayout heading="Welcome back" description="Sign in to your account to continue">
    <form onsubmit={form.submitTo('post', '/login')} novalidate class="flex flex-col gap-5">
        {#if form.errors.credentials}
            <div
                role="alert"
                class="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive"
            >
                {form.errors.credentials}
            </div>
        {/if}

        <div class="flex flex-col gap-1.5">
            <Label for="email">Email address</Label>
            <Input
                id="email"
                name="email"
                type="email"
                required
                autofocus
                autocomplete="username"
                placeholder="you@example.com"
                bind:value={form.email}
                aria-invalid={Boolean(form.errors.email)}
                class="h-9"
            />
            {#if form.errors.email}<p class="text-xs text-destructive">{form.errors.email}</p>{/if}
        </div>

        <div class="flex flex-col gap-1.5">
            <div class="flex items-center justify-between">
                <Label for="password">Password</Label>
                <Link href="/forgot-password" class="text-xs font-medium text-fu-accent-text hover:underline">
                    Forgot password?
                </Link>
            </div>
            <Input
                id="password"
                name="password"
                type="password"
                required
                autocomplete="current-password"
                placeholder="Enter your password"
                bind:value={form.password}
                aria-invalid={Boolean(form.errors.password)}
                class="h-9"
            />
            {#if form.errors.password}<p class="text-xs text-destructive">{form.errors.password}</p>{/if}
        </div>

        <Button type="submit" class="h-9 w-full" disabled={form.processing}>
            {form.processing ? 'Signing in…' : 'Sign in'}
        </Button>
    </form>

    {#snippet footer()}
        Don't have an account?
        <Link href="/register" class="font-medium text-fu-accent-text hover:underline">Create an account</Link>
    {/snippet}
</AuthLayout>
