import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleChat } from '../../src/chat/chat-service.ts';
import type { AppConfig } from '../../src/config/config.ts';

const TEST_CONFIG: AppConfig = {
  port: 3000,
  openRouterApiKey: 'test-openrouter-key-123',
  openRouterModel: 'openrouter/free',
  ollamaApiKey: 'test-ollama-key-456',
  searchTimeoutMs: 1000,
  llmTimeoutMs: 1000,
  openRouterUrl: 'https://openrouter.ai/api/v1/chat/completions',
  ollamaSearchUrl: 'https://ollama.com/api/web_search',
};

function sseResponse(chunks: string[], status = 200): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

test('handleChat emite sources, tokens e done em ordem e envia histórico ao LLM', async () => {
  const events: Array<{ name: string; data: unknown }> = [];
  const calls: string[] = [];
  let llmBody: { messages?: Array<{ role: string; content: string }> } | undefined;

  const fakeFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    calls.push(url);
    if (url === TEST_CONFIG.ollamaSearchUrl) {
      return new Response(
        JSON.stringify({
          results: [
            { title: 'Doc 1', url: 'https://example.com/1', content: 'Conteúdo 1' },
            { title: 'Ruim', url: 'javascript:alert(1)', content: 'XSS' },
          ],
        }),
        { status: 200 },
      );
    }
    llmBody = JSON.parse(String(init?.body)) as typeof llmBody;
    return sseResponse([
      'data: {"choices":[{"delta":{"content":"Olá "}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"mundo"}}]}\n\n',
      'data: [DONE]\n\n',
    ]);
  };

  await handleChat({
    messages: [
      { role: 'user', content: 'Pergunta 1' },
      { role: 'assistant', content: 'Resposta 1' },
      { role: 'user', content: 'Pergunta 2' },
    ],
    config: TEST_CONFIG,
    fetchImpl: fakeFetch,
    writer: { event: (name, data) => events.push({ name, data }) },
  });

  assert.deepEqual(calls, [TEST_CONFIG.ollamaSearchUrl, TEST_CONFIG.openRouterUrl]);
  assert.deepEqual(
    events.map((event) => event.name),
    ['sources', 'token', 'token', 'done'],
  );
  assert.deepEqual(events[0].data, {
    sources: [{ title: 'Doc 1', url: 'https://example.com/1' }],
    noResults: false,
  });
  assert.deepEqual(events[1].data, { text: 'Olá ' });
  assert.deepEqual(events[2].data, { text: 'mundo' });
  assert.deepEqual(events[3].data, {});
  assert.equal(llmBody?.messages?.length, 4);
  assert.equal(llmBody?.messages?.[0].role, 'system');
  assert.deepEqual(llmBody?.messages?.slice(1), [
    { role: 'user', content: 'Pergunta 1' },
    { role: 'assistant', content: 'Resposta 1' },
    { role: 'user', content: 'Pergunta 2' },
  ]);
});

test('handleChat quando a busca falha emite error seguro e não chama o LLM', async () => {
  const events: Array<{ name: string; data: unknown }> = [];
  const calls: string[] = [];

  const fakeFetch: typeof fetch = async (input) => {
    calls.push(String(input));
    return new Response(`falha ${TEST_CONFIG.ollamaApiKey}`, { status: 500 });
  };

  await handleChat({
    messages: [{ role: 'user', content: 'Teste erro busca' }],
    config: TEST_CONFIG,
    fetchImpl: fakeFetch,
    writer: { event: (name, data) => events.push({ name, data }) },
  });

  assert.deepEqual(calls, [TEST_CONFIG.ollamaSearchUrl]);
  assert.equal(events.length, 1);
  assert.equal(events[0].name, 'error');
  const serialized = JSON.stringify(events[0].data);
  assert.ok(!serialized.includes(TEST_CONFIG.ollamaApiKey));
});

test('handleChat com zero resultados emite noResults: true e ainda chama o LLM', async () => {
  const events: Array<{ name: string; data: unknown }> = [];
  const calls: string[] = [];

  const fakeFetch: typeof fetch = async (input) => {
    calls.push(String(input));
    if (String(input) === TEST_CONFIG.ollamaSearchUrl) {
      return new Response(JSON.stringify({ results: [] }), { status: 200 });
    }
    return sseResponse([
      'data: {"choices":[{"delta":{"content":"Sem fontes"}}]}\n\n',
      'data: [DONE]\n\n',
    ]);
  };

  await handleChat({
    messages: [{ role: 'user', content: 'Nada na web' }],
    config: TEST_CONFIG,
    fetchImpl: fakeFetch,
    writer: { event: (name, data) => events.push({ name, data }) },
  });

  assert.deepEqual(calls, [TEST_CONFIG.ollamaSearchUrl, TEST_CONFIG.openRouterUrl]);
  assert.deepEqual(events[0], {
    name: 'sources',
    data: { sources: [], noResults: true },
  });
  assert.deepEqual(
    events.map((event) => event.name),
    ['sources', 'token', 'done'],
  );
});

test('handleChat com falha no meio do stream mantém parciais e emite error sem done', async () => {
  const events: Array<{ name: string; data: unknown }> = [];

  const fakeFetch: typeof fetch = async (input) => {
    if (String(input) === TEST_CONFIG.ollamaSearchUrl) {
      return new Response(JSON.stringify({ results: [] }), { status: 200 });
    }
    return sseResponse([
      'data: {"choices":[{"delta":{"content":"Parcial"}}]}\n\n',
      'data: {quebrado\n\n',
    ]);
  };

  await handleChat({
    messages: [{ role: 'user', content: 'Quebrar no meio' }],
    config: TEST_CONFIG,
    fetchImpl: fakeFetch,
    writer: { event: (name, data) => events.push({ name, data }) },
  });

  assert.deepEqual(
    events.map((event) => event.name),
    ['sources', 'token', 'error'],
  );
  const serialized = JSON.stringify(events);
  assert.ok(!serialized.includes(TEST_CONFIG.openRouterApiKey));
  assert.ok(!serialized.includes(TEST_CONFIG.ollamaApiKey));
});
