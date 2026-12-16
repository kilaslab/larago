<script lang="ts">
    import { Form } from '@inertiajs/svelte';

    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';

    import ProfileSection from '@/components/profile-section.svelte';
</script>

<ProfileSection
    title="Update password"
    description="Use a long, unique password. Your other browsers are signed out when it changes."
>
    <Form
        action="/user/password"
        method="put"
        options={{ preserveScroll: true }}
        resetOnSuccess
        class="flex flex-col gap-5"
    >
        {#snippet children({ errors, processing })}
            <div class="flex flex-col gap-1.5">
                <Label for="current_password">Current password</Label>
                <Input
                    id="current_password"
                    name="current_password"
                    type="password"
                    required
                    autocomplete="current-password"
                    aria-invalid={Boolean(errors.current_password)}
                    class="h-9"
                />
                {#if errors.current_password}
                    <p class="text-xs text-destructive">{errors.current_password}</p>
                {/if}
            </div>

            <div class="flex flex-col gap-1.5">
                <Label for="password">New password</Label>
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
                <Label for="password_confirmation">Confirm new password</Label>
                <Input
                    id="password_confirmation"
                    name="password_confirmation"
                    type="password"
                    required
                    minlength={8}
                    autocomplete="new-password"
                    aria-invalid={Boolean(errors.password_confirmation)}
                    class="h-9"
                />
                {#if errors.password_confirmation}
                    <p class="text-xs text-destructive">{errors.password_confirmation}</p>
                {/if}
            </div>

            <div class="flex justify-end border-t border-border pt-5">
                <Button type="submit" disabled={processing}>{processing ? 'Updating…' : 'Update password'}</Button>
            </div>
        {/snippet}
    </Form>
</ProfileSection>
