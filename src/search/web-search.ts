export interface SearchWebOptions {
  apiKey: string;
  timeoutMs: number;
  url?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

export type SearchErrorCode = 'http_error' | 'timeout' | 'network_error' | 'invalid_response';

/**
 * Erro seguro da busca web (Ollama Web Search). Nunca inclui a chave de API,
 * cabeçalhos ou corpo bruto do provedor.
 */
export class SearchError extends Error {
  readonly code: SearchErrorCode;
  readonly status?: number;

  constructor(code: SearchErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'SearchError';
    this.code = code;
    this.status = status;
  }
}

export const DEFAULT_OLLAMA_SEARCH_URL = 'https://ollama.com/api/web_search';

/**
 * Consulta a Ollama Web Search usando a pergunta atual.
 * Retorna o array bruto `results` para normalização posterior em `sources.ts`.
 *
 * @throws SearchError em HTTP não-2xx, timeout, falha de rede ou JSON inválido.
 */
export async function searchWeb(
  query: string,
  options: SearchWebOptions,
): Promise<unknown[]> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const endpoint = options.url ?? DEFAULT_OLLAMA_SEARCH_URL;

  const controller = new AbortController();
  let timedOut = false;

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

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs);

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new SearchError(
        'http_error',
        'Não foi possível consultar a busca na web no momento.',
        response.status,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new SearchError(
        'invalid_response',
        'A busca na web retornou uma resposta inválida.',
      );
    }

    if (
      typeof payload !== 'object' ||
      payload === null ||
      !Array.isArray((payload as Record<string, unknown>).results)
    ) {
      throw new SearchError(
        'invalid_response',
        'A busca na web retornou um formato inesperado.',
      );
    }

    return (payload as { results: unknown[] }).results;
  } catch (error) {
    if (error instanceof SearchError) {
      throw error;
    }
    if (timedOut) {
      throw new SearchError(
        'timeout',
        'A busca na web demorou mais do que o esperado. Tente novamente.',
      );
    }
    throw new SearchError(
      'network_error',
      'Não foi possível conectar ao serviço de busca na web.',
    );
  } finally {
    clearTimeout(timer);
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}
