<script lang="ts">
    import { Form, Link } from '@inertiajs/svelte';

    import { Button } from '@/components/ui/button';
    import AuthLayout from '@/layouts/AuthLayout.svelte';

    let { email }: { email: string } = $props();
</script>

<AuthLayout heading="Verify your email" description="Open the link we sent you to finish setting up your account">
    <p class="text-sm text-fu-muted">
        We sent a verification link to <span class="font-medium text-fu-ink">{email}</span>. It expires in an hour.
        Didn't get it? Check your spam folder or ask for another one.
    </p>

    <Form action="/email/verification-notification" method="post" class="mt-6">
        {#snippet children({ processing })}
            <Button type="submit" class="w-full" disabled={processing}>
                {processing ? 'Sending...' : 'Send the link again'}
            </Button>
        {/snippet}
    </Form>

    {#snippet footer()}
        Wrong address?
        <Link href="/user/profile" class="font-medium text-fu-accent-text hover:underline">Change it</Link>
        or
        <Link href="/logout" method="post" as="button" class="font-medium text-fu-accent-text hover:underline">
            sign out
        </Link>
    {/snippet}
</AuthLayout>
