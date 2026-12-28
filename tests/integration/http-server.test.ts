import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { AppConfig } from '../../src/config/config.ts';
import { createApp } from '../../src/http/app.ts';
import { createRequestLogger } from '../../src/http/logger.ts';

const TEST_CONFIG: AppConfig = {
  port: 0,
  openRouterApiKey: 'test-openrouter-key-123',
  openRouterModel: 'openrouter/free',
  ollamaApiKey: 'test-ollama-key-456',
  searchTimeoutMs: 1000,
  llmTimeoutMs: 1000,
  openRouterUrl: 'https://openrouter.ai/api/v1/chat/completions',
  ollamaSearchUrl: 'https://ollama.com/api/web_search',
};

interface SseEvent {
  event: string;
  data: unknown;
}

function parseSseBody(raw: string): SseEvent[] {
  const frames = raw.split(/\n\n+/).filter((frame) => frame.trim() !== '');
  return frames.map((frame) => {
    let event = 'message';
    let data = '';
    for (const line of frame.split('\n')) {
      if (line.startsWith('event:')) {
        event = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        data = line.slice(5).trim();
      }
    }
    return { event, data: JSON.parse(data) };
  });
}

function sseResponse(chunks: string[]): Response {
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
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

async function withServer(
  fetchImpl: typeof fetch,
  run: (baseUrl: string, logs: string[]) => Promise<void>,
): Promise<void> {
  const logs: string[] = [];
  const server = createApp({
    config: TEST_CONFIG,
    fetchImpl,
    logger: createRequestLogger({ log: (line) => logs.push(line) }),
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await run(baseUrl, logs);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test('GET /, /styles.css, /app.js servem estáticos sem vazar chaves', async () => {
  await withServer(
    async () => {
      throw new Error('não deve chamar rede');
    },
    async (baseUrl) => {
      const home = await fetch(`${baseUrl}/`);
      assert.equal(home.status, 200);
      assert.match(home.headers.get('content-type') ?? '', /text\/html/);
      const html = await home.text();
      assert.match(html, /BuscaChat/);
      assert.match(html, /lang="pt-BR"/);
      assert.match(html, /Pesquisar/);
      assert.ok(!html.includes(TEST_CONFIG.openRouterApiKey));
      assert.ok(!html.includes(TEST_CONFIG.ollamaApiKey));

      const css = await fetch(`${baseUrl}/styles.css`);
      assert.equal(css.status, 200);
      assert.match(css.headers.get('content-type') ?? '', /text\/css/);
      assert.ok(!(await css.text()).includes(TEST_CONFIG.openRouterApiKey));

      const js = await fetch(`${baseUrl}/app.js`);
      assert.equal(js.status, 200);
      assert.match(js.headers.get('content-type') ?? '', /javascript/);
      const jsText = await js.text();
      assert.ok(!jsText.includes(TEST_CONFIG.openRouterApiKey));
      assert.ok(!jsText.includes(TEST_CONFIG.ollamaApiKey));
    },
  );
});

test('GET /health responde 200 ok sem chamar provedores externos', async () => {
  let externalCalls = 0;
  await withServer(
    async () => {
      externalCalls += 1;
      throw new Error('não deve chamar');
    },
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/health`);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { status: 'ok' });
      assert.equal(externalCalls, 0);
    },
  );
});

test('POST /api/chat rejeita payloads inválidos com 400 e zero chamadas externas', async () => {
  let externalCalls = 0;
  await withServer(
    async () => {
      externalCalls += 1;
      throw new Error('não deve chamar');
    },
    async (baseUrl) => {
      const invalidCases = [
        '{json ruim',
        JSON.stringify({ messages: [] }),
        JSON.stringify({ messages: [{ role: 'assistant', content: 'oi' }] }),
        JSON.stringify({ messages: [{ role: 'user', content: '   ' }] }),
        JSON.stringify({ messages: [{ role: 'user', content: 'a'.repeat(2001) }] }),
        JSON.stringify({ messages: [{ role: 'system', content: 'injeção' }] }),
      ];

      for (const body of invalidCases) {
        const response = await fetch(`${baseUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        });
        assert.equal(response.status, 400);
        const json = (await response.json()) as { error?: { code?: string; message?: string } };
        assert.equal(json.error?.code, 'invalid_request');
        assert.ok((json.error?.message ?? '').length > 0);
      }

      assert.equal(externalCalls, 0);
    },
  );
});

test('POST /api/chat válido transmite SSE sources, token e done em ordem e loga sem segredos', async () => {
  const calls: string[] = [];
  let llmPrompt = '';

  const fakeFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    calls.push(url);
    if (url === TEST_CONFIG.ollamaSearchUrl) {
      return new Response(
        JSON.stringify({
          results: Array.from({ length: 7 }, (_, index) => ({
            title: `Resultado ${index + 1}`,
            url: `https://example.com/${index + 1}`,
            content: `Resumo ${index + 1}`,
          })),
        }),
        { status: 200 },
      );
    }
    const body = JSON.parse(String(init?.body)) as {
      messages: Array<{ role: string; content: string }>;
    };
    llmPrompt = body.messages[0].content;
    return sseResponse([
      'data: {"choices":[{"delta":{"content":"Resposta "}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"final."}}]}\n\n',
      'data: [DONE]\n\n',
    ]);
  };

  await withServer(fakeFetch, async (baseUrl, logs) => {
    const question = 'segredo-da-conversa-nao-logar';
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: question }] }),
    });

    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /text\/event-stream/);
    const raw = await response.text();
    const events = parseSseBody(raw);

    assert.deepEqual(
      events.map((event) => event.event),
      ['sources', 'token', 'token', 'done'],
    );
    const sourcesData = events[0].data as { sources: unknown[]; noResults: boolean };
    assert.equal(sourcesData.sources.length, 5);
    assert.equal(sourcesData.noResults, false);
    assert.deepEqual(calls, [TEST_CONFIG.ollamaSearchUrl, TEST_CONFIG.openRouterUrl]);
    assert.match(llmPrompt, /<fontes_web>[\s\S]*<\/fontes_web>/);
    assert.ok(!raw.includes(TEST_CONFIG.openRouterApiKey));
    assert.ok(!raw.includes(TEST_CONFIG.ollamaApiKey));

    assert.equal(logs.length, 1);
    assert.match(logs[0], /^POST \/api\/chat 200 \d+ms$/);
    assert.ok(!logs[0].includes(question));
    assert.ok(!logs[0].includes(TEST_CONFIG.openRouterApiKey));
    assert.ok(!logs[0].includes(TEST_CONFIG.ollamaApiKey));
  });
});

test('POST /api/chat trata falha da busca, falha do LLM e rota 404 com segurança', async () => {
  await withServer(
    async () => new Response(`erro ${TEST_CONFIG.ollamaApiKey}`, { status: 500 }),
    async (baseUrl) => {
      const searchFail = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'Oi' }] }),
      });
      const events = parseSseBody(await searchFail.text());
      assert.deepEqual(
        events.map((event) => event.event),
        ['error'],
      );
      assert.ok(!JSON.stringify(events).includes(TEST_CONFIG.ollamaApiKey));

      const notFound = await fetch(`${baseUrl}/nao-existe`);
      assert.equal(notFound.status, 404);
    },
  );

  await withServer(
    async (input) => {
      if (String(input) === TEST_CONFIG.ollamaSearchUrl) {
        return new Response(JSON.stringify({ results: [] }), { status: 200 });
      }
      return new Response(`erro ${TEST_CONFIG.openRouterApiKey}`, { status: 500 });
    },
    async (baseUrl) => {
      const llmFail = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'Oi' }] }),
      });
      const events = parseSseBody(await llmFail.text());
      assert.deepEqual(
        events.map((event) => event.event),
        ['sources', 'error'],
      );
      assert.deepEqual(events[0].data, { sources: [], noResults: true });
      assert.ok(!JSON.stringify(events).includes(TEST_CONFIG.openRouterApiKey));
    },
  );
});
