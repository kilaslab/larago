<script lang="ts">
    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import { useZodForm } from '@/lib/form.svelte';
    import { resetPasswordSchema } from '@/modules/auth/reset-password.schema';

    let { token, email }: { token: string; email: string } = $props();

    const form = useZodForm(resetPasswordSchema, () => ({ token, email, password: '', password_confirmation: '' }));
</script>

<form onsubmit={form.submitTo('post', '/reset-password')} novalidate class="flex flex-col gap-5">
    <div class="flex flex-col gap-1.5">
        <Label for="email">Email address</Label>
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
        <Label for="password">New password</Label>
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
        <Label for="password_confirmation">Confirm new password</Label>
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
        {form.processing ? 'Resetting password…' : 'Reset password'}
    </Button>
</form>
