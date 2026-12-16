<script lang="ts">
    import { router, useHttp } from '@inertiajs/svelte';

    import { Button } from '@/components/ui/button';
    import * as Dialog from '@/components/ui/dialog';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';

    // start() sends method to action. It asks for the password first only
    // when the last confirmation is older than the server's window (3 hours),
    // or when the server refuses the action for that reason.
    let {
        title,
        description,
        action,
        method = 'post',
        destructive = false,
        confirmLabel,
        processingLabel,
    }: {
        title: string;
        description: string;
        action: string;
        method?: 'post' | 'delete';
        destructive?: boolean;
        confirmLabel: string;
        processingLabel: string;
    } = $props();

    const id = $props.id();
    const status = useHttp<Record<string, never>, { confirmed: boolean }>({});
    const form = useHttp({ password: '' });
    let open = $state(false);
    let running = false;
    let input = $state<HTMLInputElement | null>(null);

    export async function start() {
        if (running || status.processing) return;
        const response = await status.get('/user/confirmed-password-status');
        if (response?.confirmed) run();
        else open = true;
    }

    function run() {
        running = true;
        router.visit(action, {
            method,
            preserveScroll: true,
            onError: (errors) => {
                if (errors.password) open = true;
            },
            onFinish: () => (running = false),
        });
    }

    function close() {
        if (form.processing) return;
        open = false;
        form.reset();
        form.clearErrors();
    }

    function submit(event: SubmitEvent) {
        event.preventDefault();
        form.post('/user/confirm-password', {
            onSuccess: () => {
                open = false;
                form.reset();
                run();
            },
            onError: () => form.reset('password'),
        });
    }
</script>

<Dialog.Root
    {open}
    onOpenChange={(next) => {
        if (!next) close();
    }}
>
    <Dialog.Content
        showCloseButton={false}
        class="sm:max-w-md"
        onOpenAutoFocus={(event) => {
            event.preventDefault();
            input?.focus();
        }}
    >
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
