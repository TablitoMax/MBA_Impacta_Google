# Instruções de Testes — BuscaChat (Code Generation, zero-Unit)

## Configuração do runner

- **Framework:** test runner nativo do Node (`node:test` + `node:assert/strict`), sem framework de testes externo.
- **TypeScript:** executado via `tsx` (`node --import tsx ...`); `tsx` está nas devDependencies e é resolvido de `node_modules/` a partir da raiz do workspace. Isso mantém compatibilidade com Node 20.6+ (NFR6).
- **Node local (não está no PATH):** `C:\Users\waldi\AppData\Local\Temp\opencode\node-v24.24.0-win-x64\node.exe` (v24.24.0). O `npm.cmd` correspondente fica na mesma pasta.
- **Pré-requisito:** `node_modules/` instalado com `& "C:\Users\waldi\AppData\Local\Temp\opencode\node-v24.24.0-win-x64\npm.cmd" install` (gera `package-lock.json`).
- O `package.json` define `"type": "module"`. Os testes importam módulos `src/**/*.ts` diretamente (extensões `.ts` permitidas pelo `tsconfig`), sem etapa de build.

## Comandos (executar a partir da raiz do workspace)

Suíte completa desta unidade (zero-Unit: o estágio inteiro; caminhos explícitos, sem glob):

```
& "C:\Users\waldi\AppData\Local\Temp\opencode\node-v24.24.0-win-x64\node.exe" --import tsx --test tests/unit/config.test.ts tests/unit/chat-validation.test.ts tests/unit/sources-prompt.test.ts tests/unit/web-search.test.ts tests/unit/openrouter.test.ts tests/unit/chat-service.test.ts tests/unit/logger.test.ts tests/integration/http-server.test.ts tests/integration/ui.test.ts
```

Comandos de qualidade (NFR3; não são testes de unidade):

```
& "C:\Users\waldi\AppData\Local\Temp\opencode\node-v24.24.0-win-x64\node.exe" node_modules/eslint/bin/eslint.js .
```

```
& "C:\Users\waldi\AppData\Local\Temp\opencode\node-v24.24.0-win-x64\node.exe" node_modules/typescript/bin/tsc --noEmit
```

No CI (GitHub Actions, Node 20.x e 24.x com `node` no PATH), os equivalentes são `npm test`, `npm run lint` e `npm run typecheck`.

## Cobertura esperada

- Estratégia **Minimal**, escopo `poc`: **sem piso de cobertura** de linhas (não há threshold de coverage configurado).
- Um teste verificável por requisito (`FR1`–`FR9`, `NFR1`–`NFR6`) no nível mais estreito eficaz e pelo menos um teste de caminho feliz por componente; alvo aproximado de 25–30 testes no total, todos verdes.
- Todo critério de aceite `AC1.x.y` relevante para comportamento de servidor/domínio deve ter pelo menos uma asserção correspondente nos testes unitários ou de integração; comportamento exclusivamente visual é coberto pelos testes estáticos de `public/` e pela demonstração manual na etapa Build and Test.

## Mocking e isolamento

- **Sem rede real:** clientes e servidor recebem `fetchImpl` injetável; os testes usam um `fetch` falso que devolve `Response` com JSON (busca) ou `ReadableStream` de SSE (OpenRouter). Nenhum teste chama Ollama, OpenRouter, `ollama.com` ou `openrouter.ai`.
- **Servidor HTTP:** `createApp(...)` escuta em `127.0.0.1` com porta `0` (efêmera); fechar o servidor em `after`/`finally`; requisições de teste usam `fetch` real para `localhost` (loopback permitido) apenas com provedores simulados.
- **Tempo e timeout:** usar `AbortController`/timeouts curtos (ex.: 20–50 ms) em testes de timeout; não esperar os 30 s/60 s reais.
- **Configuração:** `loadConfig(envObjeto, cwdFake)` recebe o objeto de ambiente e um diretório temporário explícitos; nunca ler o `.env` real da raiz nos testes. Salvar/restaurar `process.env` quando algum teste precisar dele.
- **Arquivos temporários:** criar `.env` de teste apenas em diretório temporário (`fs.mkdtemp` em `os.tmpdir()`) e remover após o teste.
- **Segredos falsos:** usar valores como `test-openrouter-key-123`, `test-ollama-key-456` e `sk-or-secret-should-not-leak`; asserções verificam que eles nunca aparecem em HTML, JS, respostas HTTP, eventos SSE ou logs.

## Dados de teste

- Fixtures inline e determinísticas: resultados de busca com URL `https://example.com/...`, títulos e conteúdos com tamanhos nos limites (999/1.000/1.001 caracteres; pergunta com 2.000/2.001 caracteres; 2.500 caracteres em resposta `assistant` do histórico).
- Streams SSE falsos montados em pedaços (`chunks`) que podem cortar um frame no meio, incluindo `: comentário`, `data: [DONE]`, JSON malformado e erros antes/depois do primeiro token.
- Casos de XSS com strings como `<img src=x onerror=alert(1)>` e URLs `javascript:alert(1)`/`data:text/html,...` usados para verificar descarte/filtragem e renderização segura.

## Arquivos de teste e foco

| Arquivo | Foco principal | Requisitos |
|---|---|---|
| `tests/unit/config.test.ts` | Configuração, `.env`, defaults, falha nomeando só variáveis ausentes | FR6, FR7, NFR4 |
| `tests/unit/chat-validation.test.ts` | Validação do payload, limites 2.000/2.001, histórico `assistant` longo | FR2, FR9, NFR2 |
| `tests/unit/sources-prompt.test.ts` | Filtragem/limite de fontes, prompt com dados não confiáveis e truncamento em 1.000 | FR4, NFR2 |
| `tests/unit/web-search.test.ts` | Cliente Ollama: requisição, parse, HTTP 500, timeout | FR4, FR6 |
| `tests/unit/openrouter.test.ts` | Cliente OpenRouter: streaming incremental, timeout antes do 1º token, erros | FR5, FR6, NFR1 |
| `tests/unit/chat-service.test.ts` | Ordem `sources`/`token`/`done`/`error`, busca sempre antes do LLM, falhas | FR3–FR6, FR9 |
| `tests/unit/logger.test.ts` | Log método/rota/status/duração sem segredos nem conteúdo | NFR2, NFR4 |
| `tests/integration/http-server.test.ts` | Rotas HTTP, SSE, validação 400, estáticos sem segredos, `/health`, erros | FR1–FR9, NFR2, NFR4 |
| `tests/integration/ui.test.ts` | HTML/CSS/JS: marca, acessibilidade, sem Google, sem `localStorage`, renderização segura, responsividade, contraste | FR1, NFR2, NFR5, NFR6 |
