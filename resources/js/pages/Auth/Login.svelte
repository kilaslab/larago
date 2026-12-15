<script lang="ts">
    import { Form, Link } from '@inertiajs/svelte';

    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AuthLayout from '@/layouts/AuthLayout.svelte';
</script>

<AuthLayout heading="Welcome back" description="Sign in to your account to continue">
    <Form action="/login" method="post" class="flex flex-col gap-5">
        {#snippet children({ errors, processing })}
            {#if errors.credentials}
                <div
                    role="alert"
                    class="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive"
                >
                    {errors.credentials}
                </div>
            {/if}

            <div class="flex flex-col gap-1.5">
                <Label for="email">Email address</Label>
                <!-- svelte-ignore a11y_autofocus -->
                <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autofocus
                    autocomplete="username"
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    class="h-9"
                />
                {#if errors.email}<p class="text-xs text-destructive">{errors.email}</p>{/if}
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
                    aria-invalid={Boolean(errors.password)}
                    class="h-9"
                />
                {#if errors.password}<p class="text-xs text-destructive">{errors.password}</p>{/if}
            </div>

            <Button type="submit" class="h-9 w-full" disabled={processing}>
                {processing ? 'Signing in…' : 'Sign in'}
            </Button>
        {/snippet}
    </Form>

    {#snippet footer()}
        Don't have an account?
        <Link href="/register" class="font-medium text-fu-accent-text hover:underline">Create an account</Link>
    {/snippet}
</AuthLayout>
