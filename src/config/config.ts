import { loadDotEnv } from './dotenv.ts';

export const DEFAULT_PORT = 3000;
export const DEFAULT_SEARCH_TIMEOUT_MS = 30_000;
export const DEFAULT_LLM_TIMEOUT_MS = 60_000;
export const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const OLLAMA_SEARCH_URL = 'https://ollama.com/api/web_search';

export interface AppConfig {
  port: number;
  openRouterApiKey: string;
  openRouterModel: string;
  ollamaApiKey: string;
  searchTimeoutMs: number;
  llmTimeoutMs: number;
  openRouterUrl: string;
  ollamaSearchUrl: string;
}

/**
 * Erro de configuração. Expõe apenas os nomes das variáveis ausentes ou
 * inválidas — nunca os valores recebidos.
 */
export class ConfigError extends Error {
  readonly variables: string[];

  constructor(variables: string[]) {
    super(
      `Configuração inválida: verifique as variáveis de ambiente obrigatórias ou com valor inválido (${variables.join(', ')}).`,
    );
    this.name = 'ConfigError';
    this.variables = variables;
  }
}

type EnvLike = Record<string, string | undefined>;

function parsePositiveInt(raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Valida e carrega a configuração da aplicação a partir do ambiente.
 *
 * @param env Objeto de ambiente (ex.: `process.env` ou um objeto de teste).
 * @param cwd Diretório onde procurar um `.env` opcional. Quando informado, as
 *   variáveis do arquivo preenchem apenas chaves ausentes em `env`.
 * @returns Configuração pronta para uso, com padrões aplicados.
 * @throws ConfigError quando há variáveis obrigatórias ausentes ou valores
 *   numéricos inválidos; a mensagem lista apenas os nomes das variáveis.
 */
export function loadConfig(env: EnvLike, cwd?: string): AppConfig {
  let source: EnvLike = env;
  if (cwd !== undefined) {
    const merged: Record<string, string | undefined> = { ...env };
    loadDotEnv(cwd, merged as NodeJS.ProcessEnv);
    source = merged;
  }

  const variables: string[] = [];

  const readRequired = (name: string): string => {
    const value = source[name];
    if (typeof value !== 'string' || value.trim() === '') {
      variables.push(name);
      return '';
    }
    return value.trim();
  };

  const openRouterApiKey = readRequired('OPENROUTER_API_KEY');
  const openRouterModel = readRequired('OPENROUTER_MODEL');
  const ollamaApiKey = readRequired('OLLAMA_API_KEY');

  const readInt = (
    name: string,
    defaultValue: number,
    isValid: (value: number) => boolean,
  ): number => {
    const raw = source[name];
    if (raw === undefined || raw.trim() === '') {
      return defaultValue;
    }
    const parsed = parsePositiveInt(raw.trim());
    if (parsed === null || !isValid(parsed)) {
      variables.push(name);
      return defaultValue;
    }
    return parsed;
  };

  const port = readInt('PORT', DEFAULT_PORT, (value) => value >= 1 && value <= 65_535);
  const searchTimeoutMs = readInt(
    'SEARCH_TIMEOUT_MS',
    DEFAULT_SEARCH_TIMEOUT_MS,
    (value) => value > 0,
  );
  const llmTimeoutMs = readInt(
    'LLM_TIMEOUT_MS',
    DEFAULT_LLM_TIMEOUT_MS,
    (value) => value > 0,
  );

  if (variables.length > 0) {
    throw new ConfigError(variables);
  }

  return {
    port,
    openRouterApiKey,
    openRouterModel,
    ollamaApiKey,
    searchTimeoutMs,
    llmTimeoutMs,
    openRouterUrl: OPENROUTER_CHAT_URL,
    ollamaSearchUrl: OLLAMA_SEARCH_URL,
  };
}
