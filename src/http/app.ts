import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import { handleChat } from '../chat/chat-service.ts';
import { validateChatPayload } from '../chat/validation.ts';
import type { AppConfig } from '../config/config.ts';
import { createRequestLogger } from './logger.ts';
import type { RequestLogger } from './logger.ts';
import { applySecurityHeaders, serveStaticAsset } from './static.ts';

export const MAX_REQUEST_BODY_BYTES = 1024 * 1024; // 1 MB

export interface CreateAppOptions {
  config: AppConfig;
  fetchImpl?: typeof fetch;
  staticDir?: string;
  logger?: RequestLogger;
  now?: () => number;
}

class PayloadTooLargeError extends Error {
  constructor() {
    super('O corpo da requisição excede o limite permitido.');
    this.name = 'PayloadTooLargeError';
  }
}

class InvalidJsonError extends Error {
  constructor() {
    super('JSON malformado no corpo da requisição.');
    this.name = 'InvalidJsonError';
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  applySecurityHeaders(res);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function formatSseFrame(eventName: string, data: unknown): string {
  return `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
}

async function readJsonBody(req: IncomingMessage, maxBytes: number): Promise<unknown> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buffer.length;
    if (totalBytes > maxBytes) {
      throw new PayloadTooLargeError();
    }
    chunks.push(buffer);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (raw === '') {
    throw new InvalidJsonError();
  }

  try {
    return JSON.parse(raw);
  } catch {
    throw new InvalidJsonError();
  }
}

function getPathname(rawUrl: string | undefined): string {
  const target = rawUrl ?? '/';
  const queryIndex = target.indexOf('?');
  const pathOnly = queryIndex === -1 ? target : target.slice(0, queryIndex);
  return pathOnly === '' ? '/' : pathOnly;
}

/**
 * Cria o servidor HTTP da aplicação (sem chamar `listen`).
 * Rotas: `GET /`, `/styles.css`, `/app.js`, `GET /health` e `POST /api/chat` (SSE).
 */
export function createApp(options: CreateAppOptions): Server {
  const staticDir = options.staticDir ?? resolve(process.cwd(), 'public');
  const logger = options.logger ?? createRequestLogger();
  const now = options.now ?? (() => Date.now());

  const server = createServer((req, res) => {
    const startedAt = now();
    const method = req.method ?? 'GET';
    const pathname = getPathname(req.url);

    res.on('finish', () => {
      logger.record({
        method,
        path: pathname,
        status: res.statusCode,
        durationMs: now() - startedAt,
      });
    });

    void handleRequest(req, res, method, pathname, options, staticDir).catch(() => {
      if (!res.headersSent) {
        sendJson(res, 500, {
          error: {
            code: 'internal_error',
            message: 'Ocorreu um erro interno inesperado.',
          },
        });
      } else if (!res.writableEnded) {
        res.write(
          formatSseFrame('error', {
            message: 'Ocorreu um erro interno durante a resposta.',
          }),
        );
        res.end();
      }
    });
  });

  return server;
}

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  options: CreateAppOptions,
  staticDir: string,
): Promise<void> {
  if (method === 'GET' && pathname === '/health') {
    sendJson(res, 200, { status: 'ok' });
    return;
  }

  if (method === 'GET') {
    const served = await serveStaticAsset(pathname, staticDir, res);
    if (served) {
      return;
    }
  }

  if (method === 'POST' && pathname === '/api/chat') {
    let payload: unknown;
    try {
      payload = await readJsonBody(req, MAX_REQUEST_BODY_BYTES);
    } catch (error) {
      if (error instanceof PayloadTooLargeError) {
        sendJson(res, 413, {
          error: { code: 'payload_too_large', message: error.message },
        });
        return;
      }
      sendJson(res, 400, {
        error: {
          code: 'invalid_request',
          message: 'JSON malformado no corpo da requisição.',
        },
      });
      return;
    }

    const validation = validateChatPayload(payload);
    if (!validation.ok) {
      sendJson(res, 400, {
        error: {
          code: 'invalid_request',
          message: validation.message,
        },
      });
      return;
    }

    const abortController = new AbortController();
    const onClose = (): void => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    };
    res.on('close', onClose);

    applySecurityHeaders(res);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    try {
      await handleChat({
        messages: validation.messages,
        config: options.config,
        fetchImpl: options.fetchImpl,
        signal: abortController.signal,
        writer: {
          event(name, data) {
            if (!res.writableEnded && !res.destroyed) {
              res.write(formatSseFrame(name, data));
            }
          },
        },
      });
    } finally {
      res.removeListener('close', onClose);
      if (!res.writableEnded) {
        res.end();
      }
    }
    return;
  }

  sendJson(res, 404, {
    error: {
      code: 'not_found',
      message: 'Rota não encontrada.',
    },
  });
}
