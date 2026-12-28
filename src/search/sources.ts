export interface WebResult {
  title: string;
  url: string;
  content: string;
}

export interface PublicSource {
  title: string;
  url: string;
}

export const MAX_SOURCES = 5;

/**
 * Normaliza resultados brutos da busca web: descarta itens sem título válido,
 * com URL inválida ou fora dos protocolos `http:`/`https:`, preserva a ordem
 * original e limita a 5 fontes.
 */
export function normalizeSources(results: readonly unknown[]): WebResult[] {
  const normalized: WebResult[] = [];

  for (const item of results) {
    if (normalized.length >= MAX_SOURCES) {
      break;
    }
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const record = item as Record<string, unknown>;
    if (typeof record.title !== 'string' || record.title.trim() === '') {
      continue;
    }
    if (typeof record.url !== 'string' || record.url.trim() === '') {
      continue;
    }
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(record.url.trim());
    } catch {
      continue;
    }
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      continue;
    }
    normalized.push({
      title: record.title.trim(),
      url: record.url.trim(),
      content: typeof record.content === 'string' ? record.content : '',
    });
  }

  return normalized;
}

/**
 * Converte resultados normalizados na forma pública enviada ao navegador
 * (`{ title, url }`), limitada a 5 itens.
 */
export function toPublicSources(results: readonly WebResult[]): PublicSource[] {
  return results.slice(0, MAX_SOURCES).map((result) => ({
    title: result.title,
    url: result.url,
  }));
}
