<script lang="ts">
    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import { useZodForm } from '@/lib/form.svelte';
    import { forgotPasswordSchema } from '@/modules/auth/forgot-password.schema';

    const form = useZodForm(forgotPasswordSchema, { email: '' });
</script>

<form onsubmit={form.submitTo('post', '/forgot-password')} novalidate class="flex flex-col gap-5">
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

    <Button type="submit" class="w-full" disabled={form.processing}>
        {form.processing ? 'Sending link…' : 'Email password reset link'}
    </Button>
</form>
