<script lang="ts">
    import { Link } from '@inertiajs/svelte';
    import { z } from 'zod';

    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AuthLayout from '@/layouts/AuthLayout.svelte';
    import { useZodForm } from '@/lib/form.svelte';

    const schema = z
        .object({
            name: z.string().min(1, 'Enter your name.').max(255, 'Use 255 characters or fewer.'),
            email: z
                .string()
                .min(1, 'Enter your email address.')
                .max(255, 'Use 255 characters or fewer.')
                .pipe(z.email('Enter a valid email address.')),
            password: z.string().min(1, 'Enter a password.').min(8, 'Use at least 8 characters.'),
            password_confirmation: z.string(),
        })
        .refine((data) => data.password === data.password_confirmation, {
            message: 'Passwords do not match.',
            path: ['password_confirmation'],
        });

    const form = useZodForm(schema, { name: '', email: '', password: '', password_confirmation: '' });
</script>

<AuthLayout heading="Create an account" description="Enter your details below to get started">
    <form onsubmit={form.submitTo('post', '/register')} novalidate class="flex flex-col gap-5">
        <div class="flex flex-col gap-1.5">
            <Label for="name">Full name</Label>
            <Input
                id="name"
                name="name"
                type="text"
                required
                autofocus
                autocomplete="name"
                placeholder="Jane Doe"
                bind:value={form.name}
                aria-invalid={Boolean(form.errors.name)}
                class="h-9"
            />
            {#if form.errors.name}<p class="text-xs text-destructive">{form.errors.name}</p>{/if}
        </div>

        <div class="flex flex-col gap-1.5">
            <Label for="email">Email address</Label>
            <Input
                id="email"
                name="email"
                type="email"
                required
                autocomplete="username"
                placeholder="you@example.com"
                bind:value={form.email}
                aria-invalid={Boolean(form.errors.email)}
                class="h-9"
            />
            {#if form.errors.email}<p class="text-xs text-destructive">{form.errors.email}</p>{/if}
        </div>

        <div class="flex flex-col gap-1.5">
            <Label for="password">Password</Label>
            <Input
                id="password"
                name="password"
                type="password"
                required
                autocomplete="new-password"
                placeholder="Minimum 8 characters"
                bind:value={form.password}
                aria-invalid={Boolean(form.errors.password)}
                class="h-9"
            />
            {#if form.errors.password}<p class="text-xs text-destructive">{form.errors.password}</p>{/if}
        </div>

        <div class="flex flex-col gap-1.5">
            <Label for="password_confirmation">Confirm password</Label>
            <Input
                id="password_confirmation"
                name="password_confirmation"
                type="password"
                required
                autocomplete="new-password"
                placeholder="Re-enter your password"
                bind:value={form.password_confirmation}
                aria-invalid={Boolean(form.errors.password_confirmation)}
                class="h-9"
            />
            {#if form.errors.password_confirmation}
                <p class="text-xs text-destructive">{form.errors.password_confirmation}</p>
            {/if}
        </div>

        <Button type="submit" class="w-full" disabled={form.processing}>
            {form.processing ? 'Creating account…' : 'Create account'}
        </Button>
    </form>

    {#snippet footer()}
        Already have an account?
        <Link href="/login" class="font-medium text-fu-accent-text hover:underline">Sign in</Link>
    {/snippet}
</AuthLayout>
