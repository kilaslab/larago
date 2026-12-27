import { Link, router } from '@inertiajs/react';
import { ArrowUp, History, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';

import { streamAnswer, type AssistantMessage, type Conversation } from './stream';

const SUGGESTIONS = ['When did I join?', 'Write a welcome email for a new teammate'];
const TOOL_LABELS: Record<string, string> = { my_account: 'Checked your account' };

type Props = {
    conversations: Conversation[];
    conversation: Conversation | null;
    messages: AssistantMessage[];
    unanswered: boolean;
    missingKey: string;
};

export function AssistantChat({ conversations, conversation, messages, unanswered, missingKey }: Props) {
    const [draft, setDraft] = useState('');
    const [error, setError] = useState('');
    const [answering, setAnswering] = useState(false);
    // The question and its growing answer, until the page has the saved ones.
    const [pending, setPending] = useState<AssistantMessage[]>([]);
    const [confirming, setConfirming] = useState(false);
    const [removing, setRemoving] = useState(false);
    const log = useRef<HTMLDivElement>(null);
    const request = useRef<AbortController>(undefined);
    const leaving = useRef(false);

    const shown = [...messages, ...pending];
    const lastText = shown.at(-1)?.text;
    const canRetry = unanswered && pending.length === 0;

    useEffect(() => () => request.current?.abort(), []);
    useEffect(() => router.on('start', () => void (leaving.current = true)), []);
    useEffect(() => router.on('finish', () => void (leaving.current = false)), []);
    useEffect(() => {
        log.current?.scrollTo?.({ top: log.current.scrollHeight });
    }, [shown.length, lastText]);

    // Empty text asks again for an answer to the last saved message.
    async function send(text: string) {
        if (answering) return;
        const { signal } = (request.current = new AbortController());
        let id = conversation?.id ?? '';
        let saved = text === '';
        const question: AssistantMessage[] = text ? [{ role: 'user', text, tools: [] }] : [];
        let answer: AssistantMessage = { role: 'assistant', text: '', tools: [] };
        const grow = (change: Partial<AssistantMessage>) => {
            answer = { ...answer, ...change };
            setPending([...question, answer]);
        };
        grow({});
        setError('');
        setDraft('');
        setAnswering(true);

        try {
            await streamAnswer(
                text,
                id,
                {
                    onStart: (conversationId) => {
                        id = conversationId;
                        saved = true;
                    },
                    onText: (delta) => grow({ text: answer.text + delta }),
                    onTool: (name) => grow({ tools: [...answer.tools, name] }),
                },
                signal,
            );
        } catch (cause) {
            if (signal.aborted) return;
            setError((cause as Error).message);
        }

        if (!saved) {
            setDraft(text);
            setPending([]);
            setAnswering(false);
            return;
        }
        // The user clicked a link just before the end: a visit now would cancel theirs.
        if (leaving.current) {
            setAnswering(false);
            return;
        }
        router.visit(`/assistant/${id}`, {
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => setPending([]),
            onFinish: () => setAnswering(false),
        });
    }

    function submit(event: SyntheticEvent) {
        event.preventDefault();
        if (draft.trim()) void send(draft.trim());
    }

    function sendOnEnter(event: KeyboardEvent) {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
    }

    function destroy() {
        router.delete(`/assistant/${conversation?.id}`, {
            onStart: () => setRemoving(true),
            onFinish: () => setRemoving(false),
            onSuccess: () => {
                setConfirming(false);
                setError('');
            },
        });
    }

    return (
        <>
            <div className="mx-auto flex h-[calc(100svh-5.5rem)] max-w-3xl flex-col gap-4 sm:h-[calc(100svh-6.5rem)] lg:h-[calc(100svh-7.75rem)]">
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <h1 className="truncate text-lg font-medium tracking-[-0.02em]">
                        {conversation?.title ?? 'Assistant'}
                    </h1>
                    <div className="ml-auto flex shrink-0 items-center gap-2">
                        {conversation && (
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Delete chat"
                                disabled={answering}
                                onClick={() => setConfirming(true)}
                            >
                                <Trash2 />
                            </Button>
                        )}
                        {conversations.length > 0 && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline">
                                        <History />
                                        History
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-72">
                                    {conversations.map((item) => (
                                        <DropdownMenuItem
                                            key={item.id}
                                            onSelect={() => router.visit(`/assistant/${item.id}`)}
                                            aria-current={item.id === conversation?.id ? 'page' : undefined}
                                            className="aria-[current=page]:font-medium"
                                        >
                                            <span className="truncate">{item.title}</span>
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                        {conversation && (
                            <Button variant="outline" asChild>
                                <Link href="/assistant">
                                    <Plus />
                                    New chat
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {shown.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
                        <p className="text-2xl font-medium tracking-[-0.03em]">What can I help with?</p>
                        {!missingKey && (
                            <div className="flex flex-wrap justify-center gap-2">
                                {SUGGESTIONS.map((suggestion) => (
                                    <Button key={suggestion} variant="outline" onClick={() => send(suggestion)}>
                                        {suggestion}
                                    </Button>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div
                        ref={log}
                        role="log"
                        aria-label="Chat"
                        aria-busy={answering}
                        className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto text-sm leading-relaxed"
                    >
                        {shown.map((message, index) =>
                            message.role === 'user' ? (
                                <p
                                    key={index}
                                    className="max-w-[85%] self-end rounded-fu-lg bg-fu-selected px-3.5 py-2 break-words whitespace-pre-wrap"
                                >
                                    {message.text}
                                </p>
                            ) : (
                                <div key={index} className="flex flex-col gap-1.5">
                                    {message.tools.map((tool, step) => (
                                        <p key={step} className="text-xs text-fu-muted">
                                            {TOOL_LABELS[tool] ?? `Used ${tool}`}
                                        </p>
                                    ))}
                                    {message.text ? (
                                        <p className="break-words whitespace-pre-wrap">{message.text}</p>
                                    ) : (
                                        answering &&
                                        index === shown.length - 1 && (
                                            <p className="text-fu-muted motion-safe:animate-pulse">Thinking…</p>
                                        )
                                    )}
                                </div>
                            ),
                        )}
                    </div>
                )}

                {(error || canRetry) && (
                    <div role="alert" className="flex items-center justify-between gap-3 text-sm">
                        <p className={error ? 'text-destructive' : 'text-fu-muted'}>
                            {error || 'This message has no answer yet.'}
                        </p>
                        {canRetry && !missingKey && (
                            <Button variant="outline" size="sm" onClick={() => send('')}>
                                Try again
                            </Button>
                        )}
                    </div>
                )}

                {missingKey ? (
                    <p role="status" className="rounded-fu-lg border border-fu-line bg-fu-sunken px-4 py-3 text-sm">
                        Add <code className="font-mono">{missingKey}</code> to <code className="font-mono">.env</code>,
                        then restart the app.
                    </p>
                ) : (
                    <form onSubmit={submit} className="relative">
                        <Textarea
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            onKeyDown={sendOnEnter}
                            aria-label="Message"
                            placeholder="Ask anything"
                            maxLength={4000}
                            rows={1}
                            className="max-h-48 min-h-12 resize-none rounded-fu-xl py-3 pr-14 pl-4"
                        />
                        <Button
                            type="submit"
                            size="icon"
                            aria-label="Send"
                            disabled={answering || !draft.trim()}
                            className="absolute right-2 bottom-2"
                        >
                            <ArrowUp />
                        </Button>
                    </form>
                )}
            </div>

            <Dialog
                open={confirming}
                onOpenChange={(next) => {
                    if (!removing) setConfirming(next);
                }}
            >
                <DialogContent showCloseButton={false} className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete this chat?</DialogTitle>
                        <DialogDescription>You can&apos;t undo this.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirming(false)} disabled={removing}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={destroy} disabled={removing}>
                            {removing ? 'Deleting…' : 'Delete chat'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
