<script lang="ts">
    import type { Snippet } from 'svelte';

    import { Button } from '@/components/ui/button';
    import * as Dialog from '@/components/ui/dialog';

    let {
        open,
        title,
        confirmLabel,
        processing = false,
        onConfirm,
        onCancel,
        children,
    }: {
        open: boolean;
        title: string;
        confirmLabel: string;
        processing?: boolean;
        onConfirm: () => void;
        onCancel: () => void;
        children: Snippet;
    } = $props();
</script>

<Dialog.Root
    {open}
    onOpenChange={(next) => {
        if (!next && !processing) onCancel();
    }}
>
    <Dialog.Content showCloseButton={false} class="sm:max-w-md">
        <Dialog.Header>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Description>{@render children()}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
            <Button type="button" variant="outline" onclick={onCancel} disabled={processing}>Cancel</Button>
            <Button type="button" variant="destructive" onclick={onConfirm} disabled={processing}>
                {processing ? 'Deleting…' : confirmLabel}
            </Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
