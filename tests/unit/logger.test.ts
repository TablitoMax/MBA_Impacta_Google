import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequestLogger } from '../../src/http/logger.ts';

test('createRequestLogger registra método, rota sem query, status e duração', () => {
  const lines: string[] = [];
  const logger = createRequestLogger({ log: (line) => lines.push(line) });

  logger.record({
    method: 'POST',
    path: '/api/chat?token=sk-or-secret-should-not-leak',
    status: 200,
    durationMs: 42.7,
  });

  assert.equal(lines.length, 1);
  assert.equal(lines[0], 'POST /api/chat 200 43ms');
  assert.ok(!lines[0].includes('sk-or-secret-should-not-leak'));
  assert.ok(!lines[0].includes('token='));
});
