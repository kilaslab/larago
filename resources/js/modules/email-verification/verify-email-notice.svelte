<script lang="ts">
    import { Form } from '@inertiajs/svelte';

    import { Button } from '@/components/ui/button';

    let { email }: { email: string } = $props();
</script>

<p class="text-sm text-fu-muted">
    We sent a verification link to <span class="font-medium text-fu-ink">{email}</span>. It expires in an hour. Didn't
    get it? Check your spam folder or ask for another one.
</p>

<Form action="/email/verification-notification" method="post" class="mt-6">
    {#snippet children({ processing })}
        <Button type="submit" class="w-full" disabled={processing}>
            {processing ? 'Sending…' : 'Send the link again'}
        </Button>
    {/snippet}
</Form>
