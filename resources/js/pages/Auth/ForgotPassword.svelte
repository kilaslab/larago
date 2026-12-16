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
    });

    const form = useZodForm(schema, { email: '' });
</script>

<AuthLayout heading="Reset your password" description="Enter your email address and we will send you a reset link">
    <form onsubmit={form.submitTo('post', '/forgot-password')} novalidate class="flex flex-col gap-5">
        <div class="flex flex-col gap-1.5">
            <Label for="email">Email Address</Label>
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

        <Button type="submit" class="w-full" disabled={form.processing}>
            {form.processing ? 'Sending link...' : 'Email password reset link'}
        </Button>
    </form>

    {#snippet footer()}
        Remember your password?
        <Link href="/login" class="font-medium text-fu-accent-text hover:underline">Back to sign in</Link>
    {/snippet}
</AuthLayout>
