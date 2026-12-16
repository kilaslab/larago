<script lang="ts">
    import { Button } from '@/components/ui/button';
    import { Checkbox } from '@/components/ui/checkbox'; // @lgs terms
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import { useZodForm } from '@/lib/form.svelte';
    import { registerSchema } from '@/modules/auth/register.schema';

    const form = useZodForm(registerSchema, {
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        terms: false, // @lgs terms
    });
</script>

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

    <!-- @lgs-if terms -->
    <div class="flex flex-col gap-1.5">
        <div class="flex items-start gap-2.5">
            <Checkbox id="terms" bind:checked={form.terms} aria-invalid={Boolean(form.errors.terms)} class="mt-0.5" />
            <Label for="terms" class="inline font-normal leading-normal">
                I agree to the
                <a href="/terms-of-service" target="_blank" class="text-fu-accent-text underline">Terms of Service</a>
                and
                <a href="/privacy-policy" target="_blank" class="text-fu-accent-text underline">Privacy Policy</a>
            </Label>
        </div>
        {#if form.errors.terms}<p class="text-xs text-destructive">{form.errors.terms}</p>{/if}
    </div>
    <!-- @lgs-end -->

    <Button type="submit" class="w-full" disabled={form.processing}>
        {form.processing ? 'Creating account…' : 'Create account'}
    </Button>
</form>
