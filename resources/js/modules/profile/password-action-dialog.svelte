<script lang="ts">
    import { useForm } from '@inertiajs/svelte';
    import { tick } from 'svelte';

    import { Button } from '@/components/ui/button';
    import * as Dialog from '@/components/ui/dialog';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';

    // Asks for the current password, then sends it to action with method
    // (DELETE by default). The server checks the password again; this only
    // collects it.
    let {
        open = $bindable(false),
        title,
        description,
        action,
        method = 'delete',
        destructive = true,
        confirmLabel,
        processingLabel,
    }: {
        open?: boolean;
        title: string;
        description: string;
        action: string;
        method?: 'post' | 'delete';
        destructive?: boolean;
        confirmLabel: string;
        processingLabel: string;
    } = $props();

    const id = $props.id();
    const form = useForm({ password: '' });
    let input = $state<HTMLInputElement | null>(null);

    $effect(() => {
        if (open) tick().then(() => input?.focus());
    });

    function close() {
        if (form.processing) return;
        open = false;
        form.reset();
        form.clearErrors();
    }

    function submit(event: SubmitEvent) {
        event.preventDefault();
        form.submit(method, action, {
            preserveScroll: true,
            // processing is still true here (Inertia clears it in onFinish),
            // so close() would return early.
            onSuccess: () => {
                open = false;
                form.clearErrors();
            },
            onFinish: () => form.reset('password'),
        });
    }
</script>

<Dialog.Root
    {open}
    onOpenChange={(next) => {
        if (!next) close();
    }}
>
    <Dialog.Content showCloseButton={false} class="sm:max-w-md">
        <form onsubmit={submit} class="grid gap-4">
            <Dialog.Header>
                <Dialog.Title>{title}</Dialog.Title>
                <Dialog.Description>{description}</Dialog.Description>
            </Dialog.Header>

            <div class="flex flex-col gap-1.5">
                <Label for={`${id}-password`}>Current password</Label>
                <Input
                    id={`${id}-password`}
                    type="password"
                    required
                    autocomplete="current-password"
                    bind:ref={input}
                    bind:value={form.password}
                    aria-invalid={Boolean(form.errors.password)}
                    class="h-9"
                />
                {#if form.errors.password}<p class="text-xs text-destructive">{form.errors.password}</p>{/if}
            </div>

            <Dialog.Footer>
                <Button type="button" variant="outline" onclick={close} disabled={form.processing}>Cancel</Button>
                <Button type="submit" variant={destructive ? 'destructive' : 'default'} disabled={form.processing}>
                    {form.processing ? processingLabel : confirmLabel}
                </Button>
            </Dialog.Footer>
        </form>
    </Dialog.Content>
</Dialog.Root>
