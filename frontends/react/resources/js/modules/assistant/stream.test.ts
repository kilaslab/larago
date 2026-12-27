import { afterEach, expect, test, vi } from 'vitest';

import { streamAnswer } from '@/modules/assistant/stream';

afterEach(() => vi.unstubAllGlobals());

// answerWith makes fetch return the chunks as a stream and records what the
// reader passes on.
async function answerWith(chunks: string[], status = 200, headers = {}) {
    const body = new ReadableStream({
        start(controller) {
            for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk));
            controller.close();
        },
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status, headers })));

    const seen: string[] = [];
    await streamAnswer(
        'Hi',
        '',
        {
            onStart: (id) => seen.push(`start ${id}`),
            onText: (text) => seen.push(text),
            onTool: (name) => seen.push(`tool ${name}`),
        },
        new AbortController().signal,
    );
    return seen;
}

test('the reader joins events that arrive split over chunks and skips keep-alive comments', async () => {
    const seen = await answerWith([
        'event: stream_start\ndata: {"conversation_id":"c1"}\n\nevent: tool_call\ndata: {"tool_name":"my_account"}\n\n: ping\n\nevent: text_',
        'delta\ndata: {"delta":"Hello"}\n',
        '\nevent: stream_end\ndata: {}\n\n',
    ]);

    expect(seen).toEqual(['start c1', 'tool my_account', 'Hello']);
});

test('text after a tool call starts a new paragraph, and a line separator stays inside its event', async () => {
    const seen = await answerWith([
        'event: text_delta\ndata: {"delta":"Let me check."}\n\nevent: tool_call\ndata: {"tool_name":"my_account"}\n\n',
        'event: text_delta\ndata: {"delta":"one\u2028two"}\n\nevent: text_delta\ndata: {"delta":"!"}\n\nevent: stream_end\ndata: {}\n\n',
    ]);

    expect(seen).toEqual(['Let me check.', 'tool my_account', '\n\none\u2028two', '!']);
});

test('the reader turns every way an answer can fail into a message', async () => {
    const start = 'event: stream_start\ndata: {"conversation_id":"c1"}\n\n';

    await expect(answerWith([start, 'event: error\ndata: {"message":"x"}\n\n'])).rejects.toThrow("couldn't answer");
    await expect(answerWith([start])).rejects.toThrow("couldn't answer");
    await expect(answerWith(['{}'], 429)).rejects.toThrow('Too many messages');
    await expect(answerWith(['{"errors":{"message":["Too long."]}}'], 422)).rejects.toThrow('Too long.');
    await expect(answerWith(['{}'], 403, { 'X-CSRF-Error': 'token-mismatch' })).rejects.toThrow('Your session ended');
});
