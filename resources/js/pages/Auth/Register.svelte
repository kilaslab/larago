<script lang="ts">
    import { Form, Link } from '@inertiajs/svelte';

    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AuthLayout from '@/layouts/AuthLayout.svelte';
</script>

<AuthLayout heading="Create an account" description="Enter your details below to get started">
    <Form action="/register" method="post" class="flex flex-col gap-5">
        {#snippet children({ errors, processing })}
            <div class="flex flex-col gap-1.5">
                <Label for="name">Full Name</Label>
                <!-- svelte-ignore a11y_autofocus -->
                <Input
                    id="name"
                    name="name"
                    type="text"
                    required
                    autofocus
                    autocomplete="name"
                    placeholder="Jane Doe"
                    aria-invalid={Boolean(errors.name)}
                    class="h-9"
                />
                {#if errors.name}<p class="text-xs text-destructive">{errors.name}</p>{/if}
            </div>

            <div class="flex flex-col gap-1.5">
                <Label for="email">Email Address</Label>
                <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autocomplete="username"
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    class="h-9"
                />
                {#if errors.email}<p class="text-xs text-destructive">{errors.email}</p>{/if}
            </div>

            <div class="flex flex-col gap-1.5">
                <Label for="password">Password</Label>
                <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    minlength={8}
                    autocomplete="new-password"
                    placeholder="Minimum 8 characters"
                    aria-invalid={Boolean(errors.password)}
                    class="h-9"
                />
                {#if errors.password}<p class="text-xs text-destructive">{errors.password}</p>{/if}
            </div>

            <div class="flex flex-col gap-1.5">
                <Label for="password_confirmation">Confirm Password</Label>
                <Input
                    id="password_confirmation"
                    name="password_confirmation"
                    type="password"
                    required
                    minlength={8}
                    autocomplete="new-password"
                    placeholder="Re-enter your password"
                    aria-invalid={Boolean(errors.password_confirmation)}
                    class="h-9"
                />
                {#if errors.password_confirmation}
                    <p class="text-xs text-destructive">{errors.password_confirmation}</p>
                {/if}
            </div>

            <Button type="submit" class="w-full" disabled={processing}>
                {processing ? 'Creating account...' : 'Create account'}
            </Button>
        {/snippet}
    </Form>

    {#snippet footer()}
        Already have an account?
        <Link href="/login" class="font-medium text-fu-accent-text hover:underline">Sign in</Link>
    {/snippet}
</AuthLayout>
