export interface RequestLogEntry {
  method: string;
  path: string;
  status: number;
  durationMs: number;
}

export interface RequestLogger {
  record: (entry: RequestLogEntry) => void;
}

export interface CreateRequestLoggerOptions {
  log?: (line: string) => void;
}

function stripQueryString(rawUrl: string): string {
  const queryIndex = rawUrl.indexOf('?');
  const pathOnly = queryIndex === -1 ? rawUrl : rawUrl.slice(0, queryIndex);
  return pathOnly === '' ? '/' : pathOnly;
}

/**
 * Cria um logger de requisições mínimo e seguro: registra apenas método,
 * rota (sem query string), status HTTP e duração em ms — nunca segredos,
 * cabeçalhos, corpo ou conteúdo de mensagens.
 */
export function createRequestLogger(
  options: CreateRequestLoggerOptions = {},
): RequestLogger {
  const log = options.log ?? ((line: string) => console.log(line));

  return {
    record(entry: RequestLogEntry): void {
      const safePath = stripQueryString(entry.path);
      const duration = Math.max(0, Math.round(entry.durationMs));
      log(`${entry.method} ${safePath} ${entry.status} ${duration}ms`);
    },
  };
}
