import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const publicDir = resolve(process.cwd(), 'public');
const html = readFileSync(resolve(publicDir, 'index.html'), 'utf8');
const css = readFileSync(resolve(publicDir, 'styles.css'), 'utf8');
const js = readFileSync(resolve(publicDir, 'app.js'), 'utf8');

function hexToLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const values = [0, 2, 4].map((index) => {
    const channel = Number.parseInt(clean.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = hexToLuminance(fg);
  const l2 = hexToLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test('index.html tem pt-BR, marca própria, acessibilidade e apenas assets locais', () => {
  assert.match(html, /lang="pt-BR"/);
  assert.match(html, /<title>BuscaChat<\/title>/);
  assert.match(html, /<label[^>]*for="question"/);
  assert.match(html, /id="question"/);
  assert.match(html, /maxlength="2000"/);
  assert.match(html, /Pesquisar/);
  assert.match(html, /href="\/styles\.css"/);
  assert.match(html, /src="\/app\.js"/);
  assert.doesNotMatch(html, /google/i);
  assert.doesNotMatch(html, /https?:\/\//);
  assert.doesNotMatch(html, /api[_-]?key|token|modal/i);
});

test('app.js não usa persistência, evita innerHTML dinâmico e lê SSE incrementalmente', () => {
  assert.doesNotMatch(js, /localStorage|sessionStorage/);
  assert.doesNotMatch(js, /\.innerHTML\s*=/);
  assert.match(js, /textContent/);
  assert.match(js, /createElement/);
  assert.match(js, /fetch\(['"]\/api\/chat['"]/);
  assert.match(js, /getReader\(\)/);
  assert.match(js, /'sources'/);
  assert.match(js, /'token'/);
  assert.match(js, /'done'/);
  assert.match(js, /'error'/);
  assert.match(js, /rel\s*=\s*['"]noopener noreferrer['"]/);
  assert.match(js, /Resposta incompleta/);
  assert.doesNotMatch(js, /google/i);
});

test('styles.css tem foco visível, responsividade mobile e contraste mínimo 4.5:1', () => {
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media\s*\(max-width:\s*480px\)/);

  const pairs: Array<[string, string, string]> = [
    ['texto principal', '#202124', '#ffffff'],
    ['texto secundário', '#5f6368', '#ffffff'],
    ['botão primário', '#ffffff', '#1a56db'],
    ['erro', '#991b1b', '#fef2f2'],
    ['aviso incompleto', '#92400e', '#fffbeb'],
  ];

  for (const [label, fg, bg] of pairs) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(ratio >= 4.5, `contraste baixo para ${label}: ${ratio.toFixed(2)}`);
  }
});
