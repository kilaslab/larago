<script lang="ts">
    import { Form, Link } from '@inertiajs/svelte';
    import { ArrowLeft } from '@lucide/svelte';

    import { Button, buttonVariants } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AppLayout from '@/layouts/AppLayout.svelte';
</script>

<AppLayout>
    <div class="mx-auto max-w-2xl">
        <div class="mb-6">
            <Link
                href="/dashboard"
                class="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft class="size-4" />
                Back to Dashboard
            </Link>
        </div>

        <div class="rounded-xl border border-border bg-card p-6 shadow-xs">
            <div>
                <h2 class="text-lg font-semibold tracking-tight">Change Password</h2>
                <p class="mt-1 text-sm text-muted-foreground">
                    Update your password using your current password. Other active sessions will be signed out.
                </p>
            </div>

            <Form action="/change-password" method="put" resetOnSuccess class="mt-6 flex flex-col gap-5">
                {#snippet children({ errors, processing })}
                    <div class="flex flex-col gap-1.5">
                        <Label for="current_password">Current Password</Label>
                        <Input
                            id="current_password"
                            name="current_password"
                            type="password"
                            required
                            autofocus
                            autocomplete="current-password"
                            placeholder="Enter your current password"
                            aria-invalid={Boolean(errors.current_password)}
                            class="h-9"
                        />
                        {#if errors.current_password}
                            <p class="text-xs text-destructive">{errors.current_password}</p>
                        {/if}
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <Label for="password">New Password</Label>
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

                    <div class="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                        <Link href="/dashboard" class={buttonVariants({ variant: 'outline' })}>Cancel</Link>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Updating...' : 'Update Password'}
                        </Button>
                    </div>
                {/snippet}
            </Form>
        </div>
    </div>
</AppLayout>
