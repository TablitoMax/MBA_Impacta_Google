import { readFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const ALLOWED_ROUTES: Record<string, string> = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/styles.css': 'styles.css',
  '/app.js': 'app.js',
};

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
};

export function applySecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'",
  );
}

/**
 * Serve apenas os arquivos estáticos públicos permitidos dentro de `staticDir`,
 * bloqueando traversal e aplicando headers de segurança básicos.
 * Retorna `true` se a rota foi atendida.
 */
export async function serveStaticAsset(
  pathname: string,
  staticDir: string,
  res: ServerResponse,
): Promise<boolean> {
  const filename = ALLOWED_ROUTES[pathname];
  if (!filename) {
    return false;
  }

  const root = resolve(staticDir);
  const fullPath = resolve(root, filename);
  if (!fullPath.startsWith(`${root}${sep}`)) {
    return false;
  }

  const contentType = MIME_TYPES[extname(fullPath)] ?? 'application/octet-stream';
  const body = await readFile(fullPath);

  applySecurityHeaders(res);
  res.statusCode = 200;
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'no-cache');
  res.end(body);
  return true;
}
