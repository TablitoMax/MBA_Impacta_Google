import type { AppConfig } from '../config/config.ts';
import { LlmError, streamChatCompletion } from '../llm/openrouter.ts';
import { normalizeSources, toPublicSources } from '../search/sources.ts';
import { SearchError, searchWeb } from '../search/web-search.ts';
import { buildChatMessages } from './prompt.ts';
import type { ChatMessage } from './validation.ts';

export interface SseWriter {
  event: (name: string, data: unknown) => void;
}

export interface HandleChatInput {
  messages: readonly ChatMessage[];
  config: AppConfig;
  fetchImpl?: typeof fetch;
  writer: SseWriter;
  signal?: AbortSignal;
}

/**
 * Orquestra o fluxo completo de `POST /api/chat` após validação do payload:
 * consulta a Ollama Web Search sempre antes do LLM, emite `sources`, monta o
 * prompt com `<fontes_web>` e transmite tokens via `token`, encerrando com
 * `done` ou `error` seguro (sem segredos, cabeçalhos, corpos de erro ou stack).
 */
export async function handleChat(input: HandleChatInput): Promise<void> {
  const { messages, config, fetchImpl, writer, signal } = input;
  const latestQuery = messages[messages.length - 1].content;

  let rawResults: unknown[];
  try {
    rawResults = await searchWeb(latestQuery, {
      apiKey: config.ollamaApiKey,
      timeoutMs: config.searchTimeoutMs,
      url: config.ollamaSearchUrl,
      fetchImpl,
      signal,
    });
  } catch (error) {
    const safeMessage =
      error instanceof SearchError
        ? error.message
        : 'Não foi possível consultar a busca na web no momento.';
    writer.event('error', { message: safeMessage });
    return;
  }

  const normalizedSources = normalizeSources(rawResults);
  const publicSources = toPublicSources(normalizedSources);
  writer.event('sources', {
    sources: publicSources,
    noResults: publicSources.length === 0,
  });

  const promptMessages = buildChatMessages(messages, normalizedSources);

  try {
    await streamChatCompletion({
      apiKey: config.openRouterApiKey,
      model: config.openRouterModel,
      messages: promptMessages,
      timeoutMs: config.llmTimeoutMs,
      url: config.openRouterUrl,
      fetchImpl,
      signal,
      onToken: (text) => {
        writer.event('token', { text });
      },
    });
  } catch (error) {
    const safeMessage =
      error instanceof LlmError
        ? error.message
        : 'Não foi possível obter resposta do modelo no momento.';
    writer.event('error', { message: safeMessage });
    return;
  }

  writer.event('done', {});
}
