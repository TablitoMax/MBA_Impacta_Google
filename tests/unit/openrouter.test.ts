import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LlmError, streamChatCompletion } from '../../src/llm/openrouter.ts';

function streamFromChunks(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

test('streamChatCompletion envia modelo/mensagens/stream e emite tokens com chunks quebrados', async () => {
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;
  const tokens: string[] = [];

  const fakeFetch: typeof fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedInit = init;
    const body = streamFromChunks([
      ': comentário keepalive\n\n',
      'data: {"choices":[{"delta":{"content":"Ol"}}',
      ']}\n\n',
      'data: {"choices":[{"delta":{"content":"á, mundo!"}}]}\n\n',
      'data: [DONE]\n\n',
    ]);
    return new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream' },
    });
  };

  await streamChatCompletion({
    apiKey: 'test-openrouter-key-123',
    model: 'openrouter/free',
    messages: [{ role: 'user', content: 'Oi' }],
    timeoutMs: 1000,
    fetchImpl: fakeFetch,
    onToken: (text) => tokens.push(text),
  });

  assert.equal(capturedUrl, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(capturedInit?.method, 'POST');
  const headers = capturedInit?.headers as Record<string, string>;
  assert.equal(headers.Authorization, 'Bearer test-openrouter-key-123');
  assert.deepEqual(JSON.parse(String(capturedInit?.body)), {
    model: 'openrouter/free',
    messages: [{ role: 'user', content: 'Oi' }],
    stream: true,
  });
  assert.deepEqual(tokens, ['Ol', 'á, mundo!']);
});

test('streamChatCompletion lança LlmError em HTTP 401/500 sem vazar chave', async () => {
  const secret = 'sk-or-secret-should-not-leak';
  const fakeFetch: typeof fetch = async () =>
    new Response(`unauthorized ${secret}`, { status: 401 });

  await assert.rejects(
    () =>
      streamChatCompletion({
        apiKey: secret,
        model: 'openrouter/free',
        messages: [{ role: 'user', content: 'Oi' }],
        timeoutMs: 1000,
        fetchImpl: fakeFetch,
        onToken: () => {},
      }),
    (error: unknown) => {
      assert.ok(error instanceof LlmError);
      assert.equal(error.code, 'http_error');
      assert.equal(error.status, 401);
      assert.ok(!error.message.includes(secret));
      return true;
    },
  );
});

test('streamChatCompletion lança timeout antes do primeiro token', async () => {
  const fakeFetch: typeof fetch = async (_input, init) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        reject(new DOMException('Aborted', 'AbortError'));
      });
    });

  await assert.rejects(
    () =>
      streamChatCompletion({
        apiKey: 'test-openrouter-key-123',
        model: 'openrouter/free',
        messages: [{ role: 'user', content: 'Oi' }],
        timeoutMs: 30,
        fetchImpl: fakeFetch,
        onToken: () => {},
      }),
    (error: unknown) => error instanceof LlmError && error.code === 'timeout',
  );
});

test('streamChatCompletion lança LlmError em JSON malformado no meio do stream', async () => {
  const tokens: string[] = [];
  const fakeFetch: typeof fetch = async () =>
    new Response(
      streamFromChunks([
        'data: {"choices":[{"delta":{"content":"Parcial"}}]}\n\n',
        'data: {json quebrado\n\n',
      ]),
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
    );

  await assert.rejects(
    () =>
      streamChatCompletion({
        apiKey: 'test-openrouter-key-123',
        model: 'openrouter/free',
        messages: [{ role: 'user', content: 'Oi' }],
        timeoutMs: 1000,
        fetchImpl: fakeFetch,
        onToken: (text) => tokens.push(text),
      }),
    (error: unknown) => error instanceof LlmError && error.code === 'invalid_stream',
  );

  assert.deepEqual(tokens, ['Parcial']);
});
