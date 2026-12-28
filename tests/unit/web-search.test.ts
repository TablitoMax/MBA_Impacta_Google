import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SearchError, searchWeb } from '../../src/search/web-search.ts';

test('searchWeb envia POST autenticado e retorna results brutos', async () => {
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;

  const fakeFetch: typeof fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response(
      JSON.stringify({
        results: [
          { title: 'Fonte A', url: 'https://example.com/a', content: 'Resumo A' },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  const results = await searchWeb('Node.js SSE', {
    apiKey: 'test-ollama-key-456',
    timeoutMs: 1000,
    fetchImpl: fakeFetch,
  });

  assert.equal(capturedUrl, 'https://ollama.com/api/web_search');
  assert.equal(capturedInit?.method, 'POST');
  const headers = capturedInit?.headers as Record<string, string>;
  assert.equal(headers.Authorization, 'Bearer test-ollama-key-456');
  assert.equal(headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(String(capturedInit?.body)), { query: 'Node.js SSE' });
  assert.deepEqual(results, [
    { title: 'Fonte A', url: 'https://example.com/a', content: 'Resumo A' },
  ]);
});

test('searchWeb lança SearchError em HTTP 500 sem vazar chave nem corpo do provedor', async () => {
  const secret = 'test-ollama-key-456';
  const fakeFetch: typeof fetch = async () =>
    new Response(`erro interno ${secret}`, { status: 500 });

  await assert.rejects(
    () =>
      searchWeb('teste erro', {
        apiKey: secret,
        timeoutMs: 1000,
        fetchImpl: fakeFetch,
      }),
    (error: unknown) => {
      assert.ok(error instanceof SearchError);
      assert.equal(error.code, 'http_error');
      assert.equal(error.status, 500);
      assert.ok(!error.message.includes(secret));
      return true;
    },
  );
});

test('searchWeb lança SearchError de timeout quando a resposta demora', async () => {
  const fakeFetch: typeof fetch = async (_input, init) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        reject(new DOMException('Aborted', 'AbortError'));
      });
    });

  await assert.rejects(
    () =>
      searchWeb('consulta lenta', {
        apiKey: 'test-ollama-key-456',
        timeoutMs: 30,
        fetchImpl: fakeFetch,
      }),
    (error: unknown) => {
      assert.ok(error instanceof SearchError);
      assert.equal(error.code, 'timeout');
      return true;
    },
  );
});

test('searchWeb lança SearchError quando JSON não contém array results', async () => {
  const fakeFetch: typeof fetch = async () =>
    new Response(JSON.stringify({ items: [] }), { status: 200 });

  await assert.rejects(
    () =>
      searchWeb('formato ruim', {
        apiKey: 'test-ollama-key-456',
        timeoutMs: 1000,
        fetchImpl: fakeFetch,
      }),
    (error: unknown) => error instanceof SearchError && error.code === 'invalid_response',
  );
});
