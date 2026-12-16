<script lang="ts">
    import { Form } from '@inertiajs/svelte';
    import { Link } from '@inertiajs/svelte'; // @lgs verification

    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import type { User } from '@/types/user';

    import ProfileSection from '@/components/profile-section.svelte';

    let { user }: { user: User } = $props();
</script>

<ProfileSection title="Profile information" description="Update your name and the email address you sign in with.">
    <Form
        action="/user/profile-information"
        method="put"
        options={{ preserveScroll: true }}
        class="flex flex-col gap-5"
    >
        {#snippet children({ errors, processing })}
            <div class="flex flex-col gap-1.5">
                <Label for="name">Name</Label>
                <Input
                    id="name"
                    name="name"
                    type="text"
                    required
                    autocomplete="name"
                    value={user.name}
                    aria-invalid={Boolean(errors.name)}
                    class="h-9"
                />
                {#if errors.name}<p class="text-xs text-destructive">{errors.name}</p>{/if}
            </div>

            <div class="flex flex-col gap-1.5">
                <Label for="email">Email address</Label>
                <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autocomplete="username"
                    value={user.email}
                    aria-invalid={Boolean(errors.email)}
                    class="h-9"
                />
                {#if errors.email}<p class="text-xs text-destructive">{errors.email}</p>{/if}
                <!-- @lgs-if verification -->
                {#if user.email_verified_at === null}
                    <p class="text-xs text-fu-muted">
                        Your email address is not verified.
                        <Link
                            href="/email/verification-notification"
                            method="post"
                            as="button"
                            preserveScroll
                            class="font-medium text-fu-accent-text hover:underline"
                        >
                            Send the link again
                        </Link>
                    </p>
                {/if}
                <!-- @lgs-end -->
            </div>

            <div class="flex justify-end border-t border-border pt-5">
                <Button type="submit" disabled={processing}>{processing ? 'Saving…' : 'Save'}</Button>
            </div>
        {/snippet}
    </Form>
</ProfileSection>
