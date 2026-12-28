import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SearchError, searchWeb } from '../../src/search/web-search.ts';

test('searchWeb consulta DuckDuckGo Instant Answer API e extrai abstract, results e related topics', async () => {
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;

  const fakeFetch: typeof fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response(
      JSON.stringify({
        Heading: 'Node.js',
        AbstractText: 'Ambiente de execução JavaScript.',
        AbstractURL: 'https://en.wikipedia.org/wiki/Node.js',
        Results: [
          {
            Text: 'Node.js Official - Site oficial do Node.js.',
            FirstURL: 'https://nodejs.org/',
          },
        ],
        RelatedTopics: [
          {
            Text: 'npm - Gerenciador de pacotes.',
            FirstURL: 'https://www.npmjs.com/',
          },
          {
            Topics: [
              {
                Text: 'V8 - Motor JavaScript.',
                FirstURL: 'https://v8.dev/',
              },
            ],
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  const results = await searchWeb('Node.js', {
    timeoutMs: 1000,
    fetchImpl: fakeFetch,
  });

  const parsedUrl = new URL(capturedUrl);
  assert.equal(parsedUrl.origin + parsedUrl.pathname, 'https://api.duckduckgo.com/');
  assert.equal(parsedUrl.searchParams.get('q'), 'Node.js');
  assert.equal(parsedUrl.searchParams.get('format'), 'json');
  assert.equal(capturedInit?.method, 'GET');

  assert.deepEqual(results, [
    {
      title: 'Node.js',
      url: 'https://en.wikipedia.org/wiki/Node.js',
      content: 'Ambiente de execução JavaScript.',
    },
    {
      title: 'Node.js Official',
      url: 'https://nodejs.org/',
      content: 'Node.js Official - Site oficial do Node.js.',
    },
    {
      title: 'npm',
      url: 'https://www.npmjs.com/',
      content: 'npm - Gerenciador de pacotes.',
    },
    {
      title: 'V8',
      url: 'https://v8.dev/',
      content: 'V8 - Motor JavaScript.',
    },
  ]);
});

test('searchWeb lança SearchError em HTTP 500 sem vazar corpo do provedor', async () => {
  const fakeFetch: typeof fetch = async () =>
    new Response('detalhe interno sensível', { status: 500 });

  await assert.rejects(
    () =>
      searchWeb('teste erro', {
        timeoutMs: 1000,
        fetchImpl: fakeFetch,
      }),
    (error: unknown) => {
      assert.ok(error instanceof SearchError);
      assert.equal(error.code, 'http_error');
      assert.equal(error.status, 500);
      assert.ok(!error.message.includes('detalhe interno sensível'));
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

test('searchWeb lança SearchError quando JSON não é um objeto', async () => {
  const fakeFetch: typeof fetch = async () =>
    new Response(JSON.stringify(['invalido']), { status: 200 });

  await assert.rejects(
    () =>
      searchWeb('formato ruim', {
        timeoutMs: 1000,
        fetchImpl: fakeFetch,
      }),
    (error: unknown) => error instanceof SearchError && error.code === 'invalid_response',
  );
});
