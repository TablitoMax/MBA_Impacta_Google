import type { LlmMessage } from '../chat/prompt.ts';

export interface StreamChatOptions {
  apiKey: string;
  model: string;
  messages: readonly LlmMessage[];
  timeoutMs: number;
  url?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  onToken: (text: string) => void;
}

export type LlmErrorCode = 'http_error' | 'timeout' | 'network_error' | 'invalid_stream';

/**
 * Erro seguro da integração com o LLM (OpenRouter). Nunca expõe chave,
 * cabeçalhos, corpo de erro do provedor ou stack trace.
 */
export class LlmError extends Error {
  readonly code: LlmErrorCode;
  readonly status?: number;

  constructor(code: LlmErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'LlmError';
    this.code = code;
    this.status = status;
  }
}

export const DEFAULT_OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

function extractDeltaContent(dataLine: string): string | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(dataLine);
  } catch {
    throw new LlmError(
      'invalid_stream',
      'A resposta do modelo chegou em formato inválido.',
    );
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new LlmError(
      'invalid_stream',
      'A resposta do modelo chegou em formato inválido.',
    );
  }

  const choices = (parsed as Record<string, unknown>).choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    return null;
  }

  const first = choices[0];
  if (typeof first !== 'object' || first === null) {
    return null;
  }

  const delta = (first as Record<string, unknown>).delta;
  if (typeof delta !== 'object' || delta === null) {
    return null;
  }

  const content = (delta as Record<string, unknown>).content;
  return typeof content === 'string' && content.length > 0 ? content : null;
}

/**
 * Envia o histórico e o contexto para a OpenRouter em modo streaming (SSE) e
 * encaminha cada delta recebido via `onToken` sem buffering adicional.
 *
 * O `timeoutMs` vale até o primeiro token (ou até os headers se o corpo ainda
 * não começou a entregar conteúdo), sendo cancelado ao receber o primeiro token.
 *
 * @throws LlmError em HTTP não-2xx, timeout antes do 1º token, erro de rede ou
 *   payload SSE malformado.
 */
export async function streamChatCompletion(options: StreamChatOptions): Promise<void> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const endpoint = options.url ?? DEFAULT_OPENROUTER_URL;

  const controller = new AbortController();
  let timedOut = false;
  let receivedFirstToken = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const clearFirstTokenTimer = (): void => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  const onExternalAbort = (): void => {
    controller.abort(options.signal?.reason);
  };
  if (options.signal) {
    if (options.signal.aborted) {
      controller.abort(options.signal.reason);
    } else {
      options.signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  timer = setTimeout(() => {
    if (!receivedFirstToken) {
      timedOut = true;
      controller.abort();
    }
  }, options.timeoutMs);

  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: options.model,
        messages: options.messages,
        stream: true,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new LlmError(
        'http_error',
        'Não foi possível obter resposta do modelo no momento.',
        response.status,
      );
    }

    if (!response.body) {
      throw new LlmError(
        'invalid_stream',
        'O serviço de modelo não retornou fluxo de resposta.',
      );
    }

    reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let streamDone = false;

    const processLine = (rawLine: string): boolean => {
      const line = rawLine.replace(/\r$/, '');
      if (line === '' || line.startsWith(':')) {
        return false;
      }
      if (!line.startsWith('data:')) {
        return false;
      }
      const data = line.slice(5).trim();
      if (data === '') {
        return false;
      }
      if (data === '[DONE]') {
        return true;
      }
      const text = extractDeltaContent(data);
      if (text !== null) {
        if (!receivedFirstToken) {
          receivedFirstToken = true;
          clearFirstTokenTimer();
        }
        options.onToken(text);
      }
      return false;
    };

    while (!streamDone) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });

      let newlineIndex = buffer.indexOf('\n');
      while (newlineIndex !== -1) {
        const line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);
        if (processLine(line)) {
          streamDone = true;
          break;
        }
        newlineIndex = buffer.indexOf('\n');
      }
    }

    if (!streamDone) {
      buffer += decoder.decode();
      if (buffer.length > 0) {
        const remainingLines = buffer.split('\n');
        for (const line of remainingLines) {
          if (processLine(line)) {
            break;
          }
        }
      }
    }
  } catch (error) {
    if (error instanceof LlmError) {
      throw error;
    }
    if (timedOut) {
      throw new LlmError(
        'timeout',
        'O modelo demorou mais do que o esperado para começar a responder. Tente novamente.',
      );
    }
    throw new LlmError(
      'network_error',
      'A conexão com o modelo foi interrompida antes do término da resposta.',
    );
  } finally {
    clearFirstTokenTimer();
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
    if (reader) {
      reader.releaseLock();
    }
  }
}
