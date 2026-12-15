<script lang="ts">
    import { Form, Link } from '@inertiajs/svelte';

    import { Button, buttonVariants } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AuthLayout from '@/layouts/AuthLayout.svelte';
    import { cn } from '@/lib/utils';

    let { token, email, valid }: { token: string; email: string; valid: boolean } = $props();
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
        <Form action="/reset-password" method="post" class="flex flex-col gap-5">
            {#snippet children({ errors, processing })}
                <input type="hidden" name="token" value={token} />

                <div class="flex flex-col gap-1.5">
                    <Label for="email">Email Address</Label>
                    <Input
                        id="email"
                        name="email"
                        type="email"
                        required
                        readonly
                        value={email}
                        autocomplete="username"
                        aria-invalid={Boolean(errors.email)}
                        class="h-9 bg-muted/50 text-muted-foreground"
                    />
                    {#if errors.email}<p class="text-xs text-destructive">{errors.email}</p>{/if}
                </div>

                <div class="flex flex-col gap-1.5">
                    <Label for="password">New Password</Label>
                    <Input
                        id="password"
                        name="password"
                        type="password"
                        required
                        autofocus
                        minlength={8}
                        autocomplete="new-password"
                        placeholder="Minimum 8 characters"
                        aria-invalid={Boolean(errors.password)}
                        class="h-9"
                    />
                    {#if errors.password}<p class="text-xs text-destructive">{errors.password}</p>{/if}
                </div>

                <div class="flex flex-col gap-1.5">
                    <Label for="password_confirmation">Confirm New Password</Label>
                    <Input
                        id="password_confirmation"
                        name="password_confirmation"
                        type="password"
                        required
                        minlength={8}
                        autocomplete="new-password"
                        placeholder="Re-enter your new password"
                        aria-invalid={Boolean(errors.password_confirmation)}
                        class="h-9"
                    />
                    {#if errors.password_confirmation}
                        <p class="text-xs text-destructive">{errors.password_confirmation}</p>
                    {/if}
                </div>

                <Button type="submit" class="w-full" disabled={processing}>
                    {processing ? 'Resetting password...' : 'Reset password'}
                </Button>
            {/snippet}
        </Form>
    </AuthLayout>
{/if}
