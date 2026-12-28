export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export const MAX_USER_MESSAGE_LENGTH = 2000;

export type ValidationResult =
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Valida o corpo de `POST /api/chat` (`{ messages: [{ role, content }] }`).
 *
 * Regras: `messages` precisa ser uma lista não vazia; cada item tem papel
 * `user` ou `assistant` e conteúdo string não vazio após `trim`; a última
 * mensagem deve ser do usuário e ter no máximo 2000 caracteres. Mensagens
 * anteriores (incluindo respostas `assistant`) não têm limite de tamanho.
 *
 * @returns `{ ok: true, messages }` (preservando o conteúdo original) ou
 *   `{ ok: false, message }` com mensagem em pt-BR pronta para o cliente.
 */
export function validateChatPayload(payload: unknown): ValidationResult {
  if (!isRecord(payload)) {
    return { ok: false, message: 'O corpo da requisição deve ser um objeto JSON.' };
  }

  const rawMessages = payload.messages;
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return { ok: false, message: 'Envie ao menos uma mensagem em "messages".' };
  }

  const messages: ChatMessage[] = [];
  for (const raw of rawMessages) {
    if (!isRecord(raw)) {
      return { ok: false, message: 'Cada mensagem deve ser um objeto com "role" e "content".' };
    }
    const role = raw.role;
    if (role !== 'user' && role !== 'assistant') {
      return {
        ok: false,
        message: 'Papel de mensagem inválido: use apenas "user" ou "assistant".',
      };
    }
    const content = raw.content;
    if (typeof content !== 'string' || content.trim() === '') {
      return { ok: false, message: 'O conteúdo da mensagem não pode estar vazio.' };
    }
    messages.push({ role, content });
  }

  const last = messages[messages.length - 1];
  if (last.role !== 'user') {
    return { ok: false, message: 'A última mensagem deve ter o papel "user".' };
  }
  if (last.content.length > MAX_USER_MESSAGE_LENGTH) {
    return {
      ok: false,
      message: `A pergunta deve ter no máximo ${MAX_USER_MESSAGE_LENGTH} caracteres.`,
    };
  }

  return { ok: true, messages };
}
