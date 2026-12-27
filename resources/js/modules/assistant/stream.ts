export interface AssistantMessage {
    role: 'user' | 'assistant';
    text: string;
    tools: string[];
}

export interface Conversation {
    id: string;
    title: string;
}

interface Handlers {
    onStart: (conversationId: string) => void;
    onText: (text: string) => void;
    onTool: (name: string) => void;
}

const FAILED = "The assistant couldn't answer. Try again in a moment.";

// streamAnswer sends a message to POST /assistant and reads the answer, which
// arrives as server-sent events. It throws an Error with a message for the
// user when no full answer came back.
export async function streamAnswer(
    message: string,
    conversationId: string,
    { onStart, onText, onTool }: Handlers,
    signal: AbortSignal,
): Promise<void> {
    const response = await fetch('/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': xsrfToken() },
        body: JSON.stringify({ message, conversation_id: conversationId }),
        signal,
    }).catch(() => {
        throw new Error("Can't reach the server. Check your connection and try again.");
    });
    if (!response.ok || !response.body) throw new Error(await refusal(response));

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    let finished = false;
    // Text before a tool call and text after it are separate paragraphs.
    let paragraph: 'none' | 'open' | 'ended' = 'none';
    for (;;) {
        const { done, value } = await reader.read().catch(() => {
            throw new Error('The connection dropped. Try again.');
        });
        if (done) break;

        // A blank line ends an event; the rest waits for the next chunk.
        const events = (buffer + value).split('\n\n');
        buffer = events.pop() ?? '';
        for (const event of events) {
            const name = field(event, 'event');
            const data = JSON.parse(field(event, 'data') ?? '{}');
            if (name === 'stream_start') onStart(data.conversation_id);
            if (name === 'text_delta') {
                onText(paragraph === 'ended' ? `\n\n${data.delta}` : data.delta);
                paragraph = 'open';
            }
            if (name === 'tool_call') {
                onTool(data.tool_name);
                if (paragraph === 'open') paragraph = 'ended';
            }
            if (name === 'stream_end') finished = true;
            if (name === 'error') throw new Error(FAILED);
        }
    }
    if (!finished) throw new Error(FAILED);
}

// Only \n ends a line here. In a regular expression, "." and "$" also stop at
// U+2028, which an answer may contain.
function field(event: string, name: string): string | undefined {
    const line = event.split('\n').find((line) => line.startsWith(`${name}:`));
    return line?.slice(name.length + 1).trimStart();
}

async function refusal(response: Response): Promise<string> {
    if (response.status === 422) {
        const { errors } = await response.json();
        return [errors?.message].flat()[0] ?? FAILED;
    }
    if (response.status === 429) return 'Too many messages. Wait a minute and try again.';
    if (response.status === 401 || response.headers.has('X-CSRF-Error')) {
        return 'Your session ended. Reload the page to sign in.';
    }
    if (response.status === 404) return 'This chat was deleted. Start a new one.';
    return FAILED;
}

// Inertia sends this cookie back by itself; fetch does not.
function xsrfToken(): string {
    return decodeURIComponent(/(?:^|; )XSRF-TOKEN=([^;]*)/.exec(document.cookie)?.[1] ?? '');
}
