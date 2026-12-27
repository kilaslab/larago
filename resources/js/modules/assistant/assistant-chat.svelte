<script lang="ts">
    import { Link, router } from '@inertiajs/svelte';
    import ArrowUp from '@lucide/svelte/icons/arrow-up';
    import History from '@lucide/svelte/icons/history';
    import Plus from '@lucide/svelte/icons/plus';
    import Trash2 from '@lucide/svelte/icons/trash-2';
    import { onDestroy, tick } from 'svelte';

    import { Button } from '@/components/ui/button';
    import * as Dialog from '@/components/ui/dialog';
    import * as DropdownMenu from '@/components/ui/dropdown-menu';
    import { Textarea } from '@/components/ui/textarea';

    import { streamAnswer, type AssistantMessage, type Conversation } from './stream';

    type Props = {
        conversations: Conversation[];
        conversation: Conversation | null;
        messages: AssistantMessage[];
        unanswered: boolean;
        missingKey: string;
    };
    const { conversations, conversation, messages, unanswered, missingKey }: Props = $props();

    const SUGGESTIONS = ['When did I join?', 'Write a welcome email for a new teammate'];
    const TOOL_LABELS: Record<string, string> = { my_account: 'Checked your account' };

    let draft = $state('');
    let error = $state('');
    let answering = $state(false);
    // The question and its growing answer, until the page has the saved ones.
    let pending = $state<AssistantMessage[]>([]);
    let confirming = $state(false);
    let removing = $state(false);
    let log = $state<HTMLElement | null>(null);

    const shown = $derived([...messages, ...pending]);
    const canRetry = $derived(unanswered && pending.length === 0);

    let request: AbortController | undefined;
    onDestroy(() => request?.abort());

    let leaving = false;
    onDestroy(router.on('start', () => (leaving = true)));
    onDestroy(router.on('finish', () => (leaving = false)));

    $effect(() => {
        void shown.at(-1)?.text;
        void tick().then(() => log?.scrollTo({ top: log.scrollHeight }));
    });

    // Empty text asks again for an answer to the last saved message.
    async function send(text: string) {
        if (answering) return;
        const { signal } = (request = new AbortController());
        let id = conversation?.id ?? '';
        let saved = text === '';
        const question: AssistantMessage[] = text ? [{ role: 'user', text, tools: [] }] : [];
        pending = [...question, { role: 'assistant', text: '', tools: [] }];
        const answer = pending[pending.length - 1];
        error = '';
        draft = '';
        answering = true;

        try {
            await streamAnswer(
                text,
                id,
                {
                    onStart: (conversationId) => {
                        id = conversationId;
                        saved = true;
                    },
                    onText: (delta) => (answer.text += delta),
                    onTool: (name) => answer.tools.push(name),
                },
                signal,
            );
        } catch (cause) {
            if (signal.aborted) return;
            error = (cause as Error).message;
        }

        if (!saved) {
            draft = text;
            pending = [];
            answering = false;
            return;
        }
        // The user clicked a link just before the end: a visit now would cancel theirs.
        if (leaving) {
            answering = false;
            return;
        }
        router.visit(`/assistant/${id}`, {
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => (pending = []),
            onFinish: () => (answering = false),
        });
    }

    function submit(event: Event) {
        event.preventDefault();
        if (draft.trim()) void send(draft.trim());
    }

    function destroy() {
        router.delete(`/assistant/${conversation?.id}`, {
            onStart: () => (removing = true),
            onFinish: () => (removing = false),
            onSuccess: () => {
                confirming = false;
                error = '';
            },
        });
    }
</script>

<div
    class="mx-auto flex h-[calc(100svh-5.5rem)] max-w-3xl flex-col gap-4 sm:h-[calc(100svh-6.5rem)] lg:h-[calc(100svh-7.75rem)]"
>
    <div class="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <h1 class="truncate text-lg font-medium tracking-[-0.02em]">{conversation?.title ?? 'Assistant'}</h1>
        <div class="ml-auto flex shrink-0 items-center gap-2">
            {#if conversation}
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete chat"
                    disabled={answering}
                    onclick={() => (confirming = true)}
                >
                    <Trash2 />
                </Button>
            {/if}
            {#if conversations.length > 0}
                <DropdownMenu.Root>
                    <DropdownMenu.Trigger>
                        {#snippet child({ props })}
                            <Button {...props} variant="outline"><History />History</Button>
                        {/snippet}
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Content align="end" class="w-72">
                        {#each conversations as item (item.id)}
                            <DropdownMenu.Item
                                onSelect={() => router.visit(`/assistant/${item.id}`)}
                                aria-current={item.id === conversation?.id ? 'page' : undefined}
                                class="aria-[current=page]:font-medium"
                            >
                                <span class="truncate">{item.title}</span>
                            </DropdownMenu.Item>
                        {/each}
                    </DropdownMenu.Content>
                </DropdownMenu.Root>
            {/if}
            {#if conversation}
                <Link
                    href="/assistant"
                    class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-fu-line-strong bg-fu-surface px-2.5 text-sm font-medium hover:bg-fu-hover"
                >
                    <Plus class="size-4" />New chat
                </Link>
            {/if}
        </div>
    </div>

    {#if shown.length === 0}
        <div class="flex flex-1 flex-col items-center justify-center gap-5 text-center">
            <p class="text-2xl font-medium tracking-[-0.03em]">What can I help with?</p>
            {#if !missingKey}
                <div class="flex flex-wrap justify-center gap-2">
                    {#each SUGGESTIONS as suggestion (suggestion)}
                        <Button variant="outline" onclick={() => send(suggestion)}>{suggestion}</Button>
                    {/each}
                </div>
            {/if}
        </div>
    {:else}
        <div
            bind:this={log}
            role="log"
            aria-label="Chat"
            aria-busy={answering}
            class="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto text-sm leading-relaxed"
        >
            {#each shown as message, index (index)}
                {#if message.role === 'user'}
                    <p
                        class="max-w-[85%] self-end rounded-fu-lg bg-fu-selected px-3.5 py-2 break-words whitespace-pre-wrap"
                    >
                        {message.text}
                    </p>
                {:else}
                    <div class="flex flex-col gap-1.5">
                        {#each message.tools as tool, step (step)}
                            <p class="text-xs text-fu-muted">{TOOL_LABELS[tool] ?? `Used ${tool}`}</p>
                        {/each}
                        {#if message.text}
                            <p class="break-words whitespace-pre-wrap">{message.text}</p>
                        {:else if answering && index === shown.length - 1}
                            <p class="text-fu-muted motion-safe:animate-pulse">Thinking…</p>
                        {/if}
                    </div>
                {/if}
            {/each}
        </div>
    {/if}

    {#if error || canRetry}
        <div role="alert" class="flex items-center justify-between gap-3 text-sm">
            <p class={error ? 'text-destructive' : 'text-fu-muted'}>{error || 'This message has no answer yet.'}</p>
            {#if canRetry && !missingKey}
                <Button variant="outline" size="sm" onclick={() => send('')}>Try again</Button>
            {/if}
        </div>
    {/if}

    {#if missingKey}
        <p role="status" class="rounded-fu-lg border border-fu-line bg-fu-sunken px-4 py-3 text-sm">
            Add <code class="font-mono">{missingKey}</code> to <code class="font-mono">.env</code>, then restart the
            app.
        </p>
    {:else}
        <form onsubmit={submit} class="relative">
            <Textarea
                bind:value={draft}
                aria-label="Message"
                placeholder="Ask anything"
                maxlength={4000}
                rows={1}
                class="max-h-48 min-h-12 resize-none rounded-fu-xl py-3 pr-14 pl-4"
                onkeydown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) submit(event);
                }}
            />
            <Button
                type="submit"
                size="icon"
                aria-label="Send"
                disabled={answering || !draft.trim()}
                class="absolute right-2 bottom-2"
            >
                <ArrowUp />
            </Button>
        </form>
    {/if}
</div>

<Dialog.Root
    open={confirming}
    onOpenChange={(next) => {
        if (!removing) confirming = next;
    }}
>
    <Dialog.Content showCloseButton={false} class="sm:max-w-md">
        <Dialog.Header>
            <Dialog.Title>Delete this chat?</Dialog.Title>
            <Dialog.Description>You can't undo this.</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
            <Button variant="outline" onclick={() => (confirming = false)} disabled={removing}>Cancel</Button>
            <Button variant="destructive" onclick={destroy} disabled={removing}>
                {removing ? 'Deleting…' : 'Delete chat'}
            </Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
