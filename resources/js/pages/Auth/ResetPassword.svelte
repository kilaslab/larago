<script lang="ts">
    import { Link } from '@inertiajs/svelte';
    import { z } from 'zod';

    import { Button, buttonVariants } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AuthLayout from '@/layouts/AuthLayout.svelte';
    import { useZodForm } from '@/lib/form.svelte';
    import { cn } from '@/lib/utils';

    let { token, email, valid }: { token: string; email: string; valid: boolean } = $props();

    const schema = z
        .object({
            token: z.string().min(1, 'The token field is required.'),
            email: z
                .string()
                .min(1, 'The email field is required.')
                .pipe(z.email('The email field must be a valid email address.')),
            password: z
                .string()
                .min(1, 'The password field is required.')
                .min(8, 'The password field must be at least 8 characters.'),
            password_confirmation: z.string(),
        })
        .refine((data) => data.password === data.password_confirmation, {
            message: 'The password confirmation does not match.',
            path: ['password_confirmation'],
        });

    const form = useZodForm(schema, () => ({ token, email, password: '', password_confirmation: '' }));
</script>

{#if !valid}
    <AuthLayout heading="Reset link invalid or expired" description="This password reset link is no longer valid">
        <div class="flex flex-col gap-4 text-center">
            <p class="text-sm text-muted-foreground">Please request a new password reset link to continue.</p>
            <Link href="/forgot-password" class={cn(buttonVariants(), 'w-full')}>Request new reset link</Link>
        </div>
    </AuthLayout>
{:else}
    <AuthLayout heading="Set a new password" description="Choose a strong password for your account">
        <form onsubmit={form.submitTo('post', '/reset-password')} novalidate class="flex flex-col gap-5">
            <div class="flex flex-col gap-1.5">
                <Label for="email">Email Address</Label>
                <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    readonly
                    value={form.email}
                    autocomplete="username"
                    aria-invalid={Boolean(form.errors.email)}
                    class="h-9 bg-muted/50 text-muted-foreground"
                />
                {#if form.errors.email}<p class="text-xs text-destructive">{form.errors.email}</p>{/if}
            </div>

            <div class="flex flex-col gap-1.5">
                <Label for="password">New Password</Label>
                <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    autofocus
                    autocomplete="new-password"
                    placeholder="Minimum 8 characters"
                    bind:value={form.password}
                    aria-invalid={Boolean(form.errors.password)}
                    class="h-9"
                />
                {#if form.errors.password}<p class="text-xs text-destructive">{form.errors.password}</p>{/if}
            </div>

            <div class="flex flex-col gap-1.5">
                <Label for="password_confirmation">Confirm New Password</Label>
                <Input
                    id="password_confirmation"
                    name="password_confirmation"
                    type="password"
                    required
                    autocomplete="new-password"
                    placeholder="Re-enter your new password"
                    bind:value={form.password_confirmation}
                    aria-invalid={Boolean(form.errors.password_confirmation)}
                    class="h-9"
                />
                {#if form.errors.password_confirmation}
                    <p class="text-xs text-destructive">{form.errors.password_confirmation}</p>
                {/if}
            </div>

            {#if form.errors.token}<p class="text-xs text-destructive">{form.errors.token}</p>{/if}

            <Button type="submit" class="w-full" disabled={form.processing}>
                {form.processing ? 'Resetting password...' : 'Reset password'}
            </Button>
        </form>
    </AuthLayout>
{/if}
