import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateChatPayload } from '../../src/chat/validation.ts';

test('aceita payload multi-turno válido e preserva papéis e ordem', () => {
  const result = validateChatPayload({
    messages: [
      { role: 'user', content: 'Qual é a capital da França?' },
      { role: 'assistant', content: 'Paris.' },
      { role: 'user', content: 'E a população?' },
    ],
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.messages, [
      { role: 'user', content: 'Qual é a capital da França?' },
      { role: 'assistant', content: 'Paris.' },
      { role: 'user', content: 'E a população?' },
    ]);
  }
});

test('rejeita messages vazio ou ausente', () => {
  const empty = validateChatPayload({ messages: [] });
  assert.equal(empty.ok, false);
  if (!empty.ok) {
    assert.ok(empty.message.length > 0);
  }

  const missing = validateChatPayload({});
  assert.equal(missing.ok, false);

  const notArray = validateChatPayload({ messages: 'olá' });
  assert.equal(notArray.ok, false);

  const notObject = validateChatPayload(null);
  assert.equal(notObject.ok, false);
});

test('rejeita última mensagem só com espaços', () => {
  const result = validateChatPayload({
    messages: [{ role: 'user', content: '   \n\t  ' }],
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.message, /vazio/i);
  }
});

test('aceita pergunta com exatamente 2000 caracteres e rejeita com 2001', () => {
  const ok = validateChatPayload({
    messages: [{ role: 'user', content: 'a'.repeat(2000) }],
  });
  assert.equal(ok.ok, true);

  const tooLong = validateChatPayload({
    messages: [{ role: 'user', content: 'a'.repeat(2001) }],
  });
  assert.equal(tooLong.ok, false);
  if (!tooLong.ok) {
    assert.match(tooLong.message, /2000/);
  }
});

test('rejeita última mensagem com papel assistant', () => {
  const result = validateChatPayload({
    messages: [
      { role: 'user', content: 'Pergunta' },
      { role: 'assistant', content: 'Resposta' },
    ],
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.message, /última mensagem/i);
  }
});

test('rejeita papel inválido e content não string', () => {
  const badRole = validateChatPayload({
    messages: [{ role: 'system', content: 'injeção' }],
  });
  assert.equal(badRole.ok, false);

  const badContent = validateChatPayload({
    messages: [{ role: 'user', content: 42 }],
  });
  assert.equal(badContent.ok, false);

  const nonObjectMessage = validateChatPayload({ messages: ['texto'] });
  assert.equal(nonObjectMessage.ok, false);
});

test('aceita resposta assistant histórica com 2500 caracteres', () => {
  const longAnswer = 'r'.repeat(2500);
  const result = validateChatPayload({
    messages: [
      { role: 'user', content: 'Pergunta anterior' },
      { role: 'assistant', content: longAnswer },
      { role: 'user', content: 'Nova pergunta válida' },
    ],
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.messages[1].content.length, 2500);
    assert.equal(result.messages[2].content, 'Nova pergunta válida');
  }
});
