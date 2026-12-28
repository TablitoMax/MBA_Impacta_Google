import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Lê um arquivo `.env` opcional (na raiz do workspace por padrão) e aplica as
 * variáveis em `targetEnv` sem sobrescrever as que já existem.
 * Ignora linhas vazias e comentários (`#`), aceita valores entre aspas
 * simples ou duplas. Retorna o objeto de ambiente atualizado.
 */
export function loadDotEnv(
  cwd: string = process.cwd(),
  targetEnv: NodeJS.ProcessEnv = process.env,
  filename = '.env',
): NodeJS.ProcessEnv {
  const filePath = resolve(cwd, filename);
  if (!existsSync(filePath)) {
    return targetEnv;
  }

  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) {
      continue;
    }

    const separator = line.indexOf('=');
    if (separator <= 0) {
      continue;
    }

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }

    if (key !== '' && targetEnv[key] === undefined) {
      targetEnv[key] = value;
    }
  }

  return targetEnv;
}
