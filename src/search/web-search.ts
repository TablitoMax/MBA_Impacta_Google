export interface SearchWebOptions {
  timeoutMs: number;
  url?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

export type SearchErrorCode = 'http_error' | 'timeout' | 'network_error' | 'invalid_response';

/**
 * Erro seguro da busca web (DuckDuckGo Instant Answer API). Nunca inclui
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

export const DEFAULT_DUCKDUCKGO_SEARCH_URL = 'https://api.duckduckgo.com/';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function deriveTitle(text: string, fallbackUrl: string): string {
  const separator = text.indexOf(' - ');
  if (separator > 0 && separator <= 80) {
    return text.slice(0, separator).trim();
  }
  const trimmed = text.trim();
  if (trimmed.length > 0) {
    return trimmed.length > 80 ? `${trimmed.slice(0, 77)}...` : trimmed;
  }
  return fallbackUrl;
}

function pushTopicItem(out: unknown[], item: unknown): void {
  if (!isRecord(item)) {
    return;
  }
  if (Array.isArray(item.Topics)) {
    for (const nested of item.Topics) {
      pushTopicItem(out, nested);
    }
    return;
  }
  if (typeof item.FirstURL === 'string' && typeof item.Text === 'string') {
    out.push({
      title: deriveTitle(item.Text, item.FirstURL),
      url: item.FirstURL,
      content: item.Text,
    });
  }
}

/**
 * Converte a resposta JSON da DuckDuckGo Instant Answer API para o formato
 * bruto `{ title, url, content }[]` esperado por `normalizeSources`.
 */
function parseDuckDuckGoResults(payload: unknown): unknown[] {
  if (!isRecord(payload)) {
    throw new SearchError(
      'invalid_response',
      'A busca na web retornou um formato inesperado.',
    );
  }

  const results: unknown[] = [];

  if (
    typeof payload.AbstractURL === 'string' &&
    payload.AbstractURL.trim() !== '' &&
    typeof payload.AbstractText === 'string' &&
    payload.AbstractText.trim() !== ''
  ) {
    const heading =
      typeof payload.Heading === 'string' && payload.Heading.trim() !== ''
        ? payload.Heading.trim()
        : deriveTitle(payload.AbstractText, payload.AbstractURL);
    results.push({
      title: heading,
      url: payload.AbstractURL,
      content: payload.AbstractText,
    });
  }

  if (Array.isArray(payload.Results)) {
    for (const item of payload.Results) {
      pushTopicItem(results, item);
    }
  }

  if (Array.isArray(payload.RelatedTopics)) {
    for (const item of payload.RelatedTopics) {
      pushTopicItem(results, item);
    }
  }

  return results;
}

/**
 * Consulta a DuckDuckGo Instant Answer API (sem necessidade de chave de API).
 * Retorna resultados brutos no formato `{ title, url, content }[]` para
 * normalização posterior em `sources.ts`.
 *
 * @throws SearchError em HTTP não-2xx, timeout, falha de rede ou JSON inválido.
 */
export async function searchWeb(
  query: string,
  options: SearchWebOptions,
): Promise<unknown[]> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.url ?? DEFAULT_DUCKDUCKGO_SEARCH_URL;

  const endpointUrl = new URL(baseUrl);
  endpointUrl.searchParams.set('q', query);
  endpointUrl.searchParams.set('format', 'json');
  endpointUrl.searchParams.set('no_html', '1');
  endpointUrl.searchParams.set('skip_disambig', '1');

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
    const response = await fetchImpl(endpointUrl.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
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

    return parseDuckDuckGoResults(payload);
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
