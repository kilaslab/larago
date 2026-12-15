<script lang="ts">
    import { Form, Link } from '@inertiajs/svelte';

    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AuthLayout from '@/layouts/AuthLayout.svelte';
</script>

<AuthLayout heading="Reset your password" description="Enter your email address and we will send you a reset link">
    <Form action="/forgot-password" method="post" class="flex flex-col gap-5">
        {#snippet children({ errors, processing })}
            <div class="flex flex-col gap-1.5">
                <Label for="email">Email Address</Label>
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

            <Button type="submit" class="w-full" disabled={processing}>
                {processing ? 'Sending link...' : 'Email password reset link'}
            </Button>
        {/snippet}
    </Form>

    {#snippet footer()}
        Remember your password?
        <Link href="/login" class="font-medium text-fu-accent-text hover:underline">Back to sign in</Link>
    {/snippet}
</AuthLayout>
