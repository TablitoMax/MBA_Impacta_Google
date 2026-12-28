import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ConfigError,
  DEFAULT_LLM_TIMEOUT_MS,
  DEFAULT_PORT,
  DEFAULT_SEARCH_TIMEOUT_MS,
  OLLAMA_SEARCH_URL,
  OPENROUTER_CHAT_URL,
  loadConfig,
} from '../../src/config/config.ts';
import { loadDotEnv } from '../../src/config/dotenv.ts';

const VALID_ENV = {
  OPENROUTER_API_KEY: 'test-openrouter-key-123',
  OPENROUTER_MODEL: 'openrouter/free',
  OLLAMA_API_KEY: 'test-ollama-key-456',
};

function withTempDir(run: (dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), 'busca-chat-config-'));
  try {
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('loadConfig carrega configuração válida com padrões', () => {
  const config = loadConfig({ ...VALID_ENV });

  assert.equal(config.port, DEFAULT_PORT);
  assert.equal(config.searchTimeoutMs, DEFAULT_SEARCH_TIMEOUT_MS);
  assert.equal(config.llmTimeoutMs, DEFAULT_LLM_TIMEOUT_MS);
  assert.equal(config.openRouterApiKey, 'test-openrouter-key-123');
  assert.equal(config.openRouterModel, 'openrouter/free');
  assert.equal(config.ollamaApiKey, 'test-ollama-key-456');
  assert.equal(config.openRouterUrl, OPENROUTER_CHAT_URL);
  assert.equal(config.ollamaSearchUrl, OLLAMA_SEARCH_URL);
});

test('loadConfig aplica sobrescritas numéricas válidas', () => {
  const config = loadConfig({
    ...VALID_ENV,
    PORT: '4100',
    SEARCH_TIMEOUT_MS: '1500',
    LLM_TIMEOUT_MS: '2500',
  });

  assert.equal(config.port, 4100);
  assert.equal(config.searchTimeoutMs, 1500);
  assert.equal(config.llmTimeoutMs, 2500);
});

test('loadConfig falha nomeando apenas as variáveis ausentes', () => {
  assert.throws(
    () => loadConfig({}),
    (error: unknown) => {
      assert.ok(error instanceof ConfigError);
      assert.deepEqual(error.variables, [
        'OPENROUTER_API_KEY',
        'OPENROUTER_MODEL',
        'OLLAMA_API_KEY',
      ]);
      assert.match(error.message, /OPENROUTER_API_KEY/);
      assert.match(error.message, /OPENROUTER_MODEL/);
      assert.match(error.message, /OLLAMA_API_KEY/);
      return true;
    },
  );
});

test('loadConfig sem OPENROUTER_MODEL lista só nomes e não vaza a chave', () => {
  const secret = 'sk-or-secret-should-not-leak';
  assert.throws(
    () =>
      loadConfig({
        OPENROUTER_API_KEY: secret,
        OLLAMA_API_KEY: 'test-ollama-key-456',
      }),
    (error: unknown) => {
      assert.ok(error instanceof ConfigError);
      assert.deepEqual(error.variables, ['OPENROUTER_MODEL']);
      assert.match(error.message, /OPENROUTER_MODEL/);
      assert.doesNotMatch(error.message, /OPENROUTER_API_KEY/);
      assert.doesNotMatch(error.message, /OLLAMA_API_KEY/);
      assert.ok(!error.message.includes(secret));
      return true;
    },
  );
});

test('loadConfig rejeita PORT e timeouts inválidos sem citar valores de chave', () => {
  const secret = 'sk-or-secret-should-not-leak';
  assert.throws(
    () =>
      loadConfig({
        ...VALID_ENV,
        OPENROUTER_API_KEY: secret,
        PORT: '70000',
        SEARCH_TIMEOUT_MS: '0',
        LLM_TIMEOUT_MS: 'abc',
      }),
    (error: unknown) => {
      assert.ok(error instanceof ConfigError);
      assert.deepEqual(error.variables, ['PORT', 'SEARCH_TIMEOUT_MS', 'LLM_TIMEOUT_MS']);
      assert.ok(!error.message.includes(secret));
      assert.ok(!error.message.includes('test-ollama-key-456'));
      assert.ok(!error.message.includes('abc'));
      return true;
    },
  );

  assert.throws(
    () => loadConfig({ ...VALID_ENV, PORT: '3000.5' }),
    (error: unknown) => error instanceof ConfigError && error.variables.includes('PORT'),
  );

  assert.throws(
    () => loadConfig({ ...VALID_ENV, PORT: '0' }),
    (error: unknown) => error instanceof ConfigError && error.variables.includes('PORT'),
  );
});

test('loadDotEnv lê .env ignorando comentários e aspas, sem sobrescrever o processo', () => {
  withTempDir((dir) => {
    writeFileSync(
      join(dir, '.env'),
      [
        '# comentário',
        '',
        'OPENROUTER_API_KEY="from-file"',
        "OLLAMA_API_KEY='from-file-quoted'",
        'OPENROUTER_MODEL=model-from-file',
        'PORT=4000',
      ].join('\n'),
      'utf8',
    );

    const env: Record<string, string | undefined> = {
      OPENROUTER_API_KEY: 'from-env',
    };
    loadDotEnv(dir, env as NodeJS.ProcessEnv);

    assert.equal(env.OPENROUTER_API_KEY, 'from-env');
    assert.equal(env.OLLAMA_API_KEY, 'from-file-quoted');
    assert.equal(env.OPENROUTER_MODEL, 'model-from-file');
    assert.equal(env.PORT, '4000');
  });
});

test('loadConfig com cwd lê .env sem sobrescrever variáveis já definidas', () => {
  withTempDir((dir) => {
    writeFileSync(
      join(dir, '.env'),
      [
        'OPENROUTER_API_KEY=from-file',
        'OPENROUTER_MODEL=openrouter/free',
        'OLLAMA_API_KEY=from-file-ollama',
        'PORT=4500',
      ].join('\n'),
      'utf8',
    );

    const config = loadConfig({ OPENROUTER_API_KEY: 'from-env' }, dir);

    assert.equal(config.openRouterApiKey, 'from-env');
    assert.equal(config.openRouterModel, 'openrouter/free');
    assert.equal(config.ollamaApiKey, 'from-file-ollama');
    assert.equal(config.port, 4500);
  });
});

test('loadDotEnv sem arquivo .env mantém o ambiente inalterado', () => {
  withTempDir((dir) => {
    const env: Record<string, string | undefined> = { PORT: '3000' };
    loadDotEnv(dir, env as NodeJS.ProcessEnv);
    assert.deepEqual(env, { PORT: '3000' });
  });
});
