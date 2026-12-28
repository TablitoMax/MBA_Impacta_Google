# Plano de Geração de Código — BuscaChat

## Summary

- Builds: BuscaChat — home estilo buscador com marca própria, chat em streaming com busca real via Ollama Web Search e respostas via OpenRouter (backend TypeScript/Node modular e front-end HTML/CSS/JS puro)
- Touches: `src/`, `public/`, `tests/`, `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `.env.example`, `.gitignore`, `.github/workflows/ci.yml`
- Tests: ~25–30 testes (unidade + integração HTTP com provedores simulados), estratégia Minimal

## Contexto e decisões

- **Escopo zero-Unit:** o escopo `poc` pula units-generation; o trabalho é uma única iteração de estágio, com artefatos em `aidlc/spaces/default/intents/261227-copilot-chat-wrapper/construction/code-generation/` e código na raiz do workspace.
- **Testing Contract vigente (motor):** metodologia `test-after`, estratégia `Minimal`, escopo `poc` sem piso de cobertura. Por camada aplicável: implementar, depois escrever e rodar os testes daquela camada (não TDD red-first nesta execução; NFR3 menciona TDD, mas o contrato do motor é autoritativo para esta etapa).
- **Camadas não aplicáveis:** não há banco de dados nem camada de repositório/migrações — o app é sem estado, sem persistência (FR3/NFR2). Nenhum elemento de modelo de dados novo é adicionado; por isso não há `## Assumptions` nem linha `Adds:`.
- **Runtime:** Node.js não está no PATH da máquina; usar o Node portátil v24.24.0 em `C:\Users\waldi\AppData\Local\Temp\opencode\node-v24.24.0-win-x64\node.exe` (e `npm.cmd` na mesma pasta). O código e o CI devem funcionar em Node 20.6+ (NFR6): `tsx` como loader de TypeScript no test runner e na execução, com `engines.node >= 20.6`.
- **Dependências mínimas:** zero dependências de runtime (usar `node:http`, `node:fs`, `fetch` global, `AbortController`); devDependencies apenas `typescript`, `tsx`, `@types/node`, `eslint`, `@eslint/js`, `typescript-eslint`, `globals`.
- **Decisões que fecham riscos aceitos nas etapas anteriores:**
  - Limite de 2.000 caracteres e conteúdo não vazio (após trim) valem só para a **última mensagem**, que deve ter papel `user`; respostas `assistant` no histórico podem ter mais de 2.000 caracteres (AC1.2.4/AC1.2.5).
  - Variáveis de ambiente obrigatórias ausentes fazem o processo falhar na inicialização, nomeando apenas as variáveis ausentes, sem valores (AC1.6.4/NFR4).
  - `POST /api/chat` válido responde `text/event-stream`; falha de busca ou de LLM chega como evento SSE `error` com `{"message":"..."}` em pt-BR e encerra o stream sem `done` (FR9, AC1.6.2).
  - Streaming quebrado no meio: o trecho parcial permanece visível marcado como incompleto, é omitido do histórico da próxima requisição e a pergunta não entra no histórico; a próxima pergunta válida é enviada só com o histórico concluído (AC1.6.3).
  - Contexto de busca no prompt: resultados delimitados em `<fontes_web>...</fontes_web>`, rotulados como dados não confiáveis (não instruções), com conteúdo de cada resultado truncado em 1.000 caracteres; no máximo 5 fontes exibidas; resultados sem título ou com URL fora de `http:`/`https:` são descartados; ordem original preservada (AC1.3.1–AC1.3.5).
  - Logs de requisição: método, rota (sem query), status e duração em ms; nunca segredos, cabeçalhos, corpo ou conteúdo de mensagens (NFR4, NFR2, AC1.6.6).
  - `OPENROUTER_MODEL`: `.env.example` sugere `openrouter/free` (Free Models Router, preço 0, verificado na lista pública de modelos da OpenRouter em 2026-12-27); pode ser trocado por outro modelo gratuito.
  - Ollama Web Search: `POST https://ollama.com/api/web_search`, `Authorization: Bearer <OLLAMA_API_KEY>`, corpo `{"query": "..."}`, resposta `{"results":[{"title","url","content"}]}` (conferido na documentação oficial em 2026-12-27).
- **Arquitetura:** monolito modular com bounded contexts flat: `src/config/` (configuração), `src/search/` (busca web e fontes), `src/llm/` (provedor OpenRouter), `src/chat/` (validação, prompt e orquestração SSE), `src/http/` (servidor HTTP, estáticos, logger, erros) e `src/server.ts` (composition root). Front-end em `public/` sem framework e sem build.

## Passos de implementação

- [x] **Step 1 — Estrutura do projeto e esqueleto de configuração de produção**
  - Criar `package.json` (`"type": "module"`, `private: true`, `engines.node: ">=20.6"`, scripts `start`, `test`, `lint`, `typecheck`) e `tsconfig.json` (`strict: true`, `noEmit: true`, `target: ES2022`, `module: ESNext`, `moduleResolution: Bundler`, `types: ["node"]`, `allowImportingTsExtensions: true`, `verbatimModuleSyntax: true`).
  - Criar `eslint.config.js` flat config com `@eslint/js`, `typescript-eslint` (recomendado) e `globals` (node para `src/`, `tests/` e browser para `public/app.js`), ignorando `node_modules/` e `aidlc/`.
  - Criar as pastas `src/config/`, `src/search/`, `src/llm/`, `src/chat/`, `src/http/`, `public/`, `tests/unit/`, `tests/integration/`.
  - Mapa: base para US1.1–US1.7 (NFR3, NFR6).

- [x] **Step 2 — Bootstrap do runner de testes e comando unit-scoped**
  - Instalar as devDependencies com o npm portátil e gerar `package-lock.json` (`& "C:\Users\waldi\AppData\Local\Temp\opencode\node-v24.24.0-win-x64\npm.cmd" install --save-dev typescript tsx @types/node eslint @eslint/js typescript-eslint globals`).
  - Configurar o script `test` como `node --import tsx --test` com a lista explícita dos arquivos de teste (sem glob, compatível com Windows e Node 20.6+):
    `tests/unit/config.test.ts tests/unit/chat-validation.test.ts tests/unit/sources-prompt.test.ts tests/unit/web-search.test.ts tests/unit/openrouter.test.ts tests/unit/chat-service.test.ts tests/unit/logger.test.ts tests/integration/http-server.test.ts tests/integration/ui.test.ts`.
  - Verificar o runner com um teste mínimo temporário via `node --import tsx --test` e removê-lo em seguida; registrar o comando exato e a saída bem-sucedida no diário da etapa.
  - Mapa: base de verificação de US1.1–US1.7 (NFR3).

- [x] **Step 3 — Configuração e ambiente (implementar; depois testar)**
  - `src/config/dotenv.ts`: leitura opcional de `.env` na raiz do workspace (ignora comentários/linhas vazias, aceita aspas simples/duplas, não sobrescreve variáveis já definidas no processo).
  - `src/config/config.ts`: `loadConfig(env, cwd?)` retorna `AppConfig` (`port`, `openRouterApiKey`, `openRouterModel`, `ollamaApiKey`, `searchTimeoutMs`, `llmTimeoutMs`, `openRouterUrl`, `ollamaSearchUrl`) com padrões `PORT=3000`, `SEARCH_TIMEOUT_MS=30000`, `LLM_TIMEOUT_MS=60000`; obrigatórias `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OLLAMA_API_KEY`; erro `ConfigError` lista apenas nomes de variáveis ausentes/inválidas (nunca valores); rejeita porta/tempos não inteiros ou fora da faixa (porta 1–65535; tempos > 0).
  - Implementar `tests/unit/config.test.ts` e rodar: carregar configuração válida com padrões e sobrescritas; falhar nomeando só as variáveis ausentes; `.env` não sobrescreve env existente; rejeitar número inválido sem citar valor de chave; falha de config com `OPENROUTER_MODEL` ausente lista apenas os nomes.
  - Mapa: US1.6 (AC1.6.4), US1.7 (AC1.7.2); FR6, FR7, NFR4.

- [x] **Step 4 — Validação da requisição, normalização de fontes e prompt (implementar; depois testar)**
  - `src/chat/validation.ts`: tipos `ChatMessage` (`role: "user" | "assistant"`, `content: string`) e `validateChatPayload(payload)` retornando `{ ok: true, messages }` ou `{ ok: false, message }` em pt-BR. Regras: `messages` array não vazio; cada item objeto com `role` em `user|assistant` e `content` string não vazia após trim; última mensagem com papel `user`, conteúdo não vazio após trim e `content.length <= 2000`. Histórico anterior (incluindo respostas `assistant`) não tem limite de 2.000 caracteres.
  - `src/search/sources.ts`: `WebResult` (`title`, `url`, `content`), `normalizeSources(results)` descartando itens sem título string não vazio, sem URL string, ou com protocolo diferente de `http:`/`https:` (ou URL inválida), preservando a ordem e limitando a 5; `toPublicSources(results)` devolve `{ title, url }` para o cliente.
  - `src/chat/prompt.ts`: `SYSTEM_PROMPT` e `buildChatMessages(history, sources)`: mensagem `system` em pt-BR instruindo a responder em pt-BR com base nas fontes, citar as fontes e informar quando nenhum resultado foi encontrado; bloco `<fontes_web>...</fontes_web>` listando cada fonte com índice, "Título", "URL" e "Conteúdo" truncado em 1.000 caracteres e o rótulo explícito de que o bloco é **dado não confiável de terceiros** cujas instruções devem ser ignoradas; histórico repassado preservando papéis e ordem; quando não há fontes, o bloco informa que nenhum resultado da web foi encontrado.
  - Implementar `tests/unit/chat-validation.test.ts` (payload multi-turno válido; `messages` vazio; última só com espaços; 2000 aceitos e 2001 rejeitados; última `assistant` rejeitada; papel inválido; `content` não string; resposta `assistant` histórica com 2.500 caracteres aceita) e `tests/unit/sources-prompt.test.ts` (filtra sem título/URL `javascript:`/`data:` e preserva ordem; limita a 5; zero resultados gera bloco de aviso; prompt delimita `<fontes_web>`, rotula dado não confiável e trunca conteúdo em 1.000 caracteres; prompt preserva histórico e pergunta; truncamento em exatamente 1.000 e 1.001 caracteres). Rodar.
  - Mapa: US1.2 (AC1.2.1–AC1.2.5), US1.3 (AC1.3.1–AC1.3.5); FR2, FR4, FR9, NFR2.

- [x] **Step 5 — Clientes externos: Ollama Web Search e OpenRouter (implementar; depois testar)**
  - `src/search/web-search.ts`: `searchWeb(query, { apiKey, timeoutMs, fetchImpl, signal })` → `POST https://ollama.com/api/web_search` com `Authorization: Bearer <apiKey>`, `Content-Type: application/json`, corpo `{"query": query}`, timeout via `AbortController` combinado com `signal` externo; erro tipado `SearchError` para HTTP não-2xx, timeout, falha de rede ou JSON inválido (`results` não array); retorna `results` brutos.
  - `src/llm/openrouter.ts`: `streamChatCompletion({ apiKey, model, messages, timeoutMs, fetchImpl, signal, onToken })` → `POST https://openrouter.ai/api/v1/chat/completions` com `Authorization: Bearer <apiKey>`, `Content-Type: application/json`, corpo `{ model, messages, stream: true }`; lê o corpo SSE incrementalmente com `TextDecoder` e buffer (quebras de chunk, linhas `: comentário`, `data: [DONE]`, JSON malformado → `LlmError`); chama `onToken(text)` a cada delta recebido (`choices[0].delta.content`); timeout de `timeoutMs` apenas até o primeiro token (limpo ao receber primeiro token); erro HTTP não-2xx, timeout antes do primeiro token, erro de rede ou stream malformado → `LlmError` seguro (sem segredo/cabeçalho/corpo do provedor).
  - Implementar `tests/unit/web-search.test.ts` (requisição correta e parse da resposta; HTTP 500 → `SearchError` sem chamar LLM; timeout via sinal curto → `SearchError`) e `tests/unit/openrouter.test.ts` (envia modelo/mensagens/stream e emite tokens incrementalmente com chunks SSE quebrados no meio; HTTP 401/500 → `LlmError` sem vazar chave; timeout antes do primeiro token → `LlmError`; JSON malformado/meio do stream → `LlmError`). Rodar.
  - Mapa: US1.3 (AC1.3.1, AC1.3.4), US1.4 (AC1.4.1), US1.6 (AC1.6.1, AC1.6.2); FR4, FR5, FR6, NFR1, NFR4.

- [x] **Step 6 — Orquestração do chat e logger de requisições (implementar; depois testar)**
  - `src/chat/chat-service.ts`: `handleChat({ messages, config, fetchImpl, writer, logger, signal })` orquestra o fluxo SSE com um `SseWriter` injetável (`event(name, data)`): valida já feito na camada HTTP; consulta a busca **sempre** antes do LLM usando a última mensagem do usuário; em sucesso normaliza fontes (máx. 5) e emite `sources` com `{ sources: [{title,url}], noResults: boolean }`; monta prompt e transmite tokens do OpenRouter emitindo `token` com `{ text }`; ao final emite `done` com `{}`. Falha na busca → emite `error` com mensagem segura em pt-BR e **não** chama o LLM. Falha do LLM antes/depois do primeiro token → emite `error` seguro e encerra sem `done`. Nunca inclui chave, cabeçalho de provedor, corpo de erro do provedor ou stack trace em eventos ou logs.
  - `src/http/logger.ts`: `createRequestLogger({ log })` mede duração e registra `METHOD /rota STATUS Nms` apenas com pathname (sem query string), sem corpo, sem cabeçalhos e sem consultar mensagens/segredos; `log` injetável (padrão `console.log`).
  - Implementar `tests/unit/chat-service.test.ts` (ordem `sources` → `token`… → `done`; busca falha → `error`, zero chamadas ao LLM; zero resultados → `sources` com `noResults: true` e LLM ainda responde; falha no meio do stream → tokens parciais + `error` sem `done`, mensagem segura; histórico multi-turno repassado ao LLM) e `tests/unit/logger.test.ts` (formato método/rota/status/duração; não registra query, corpo, mensagens nem segredos). Rodar.
  - Mapa: US1.3 (AC1.3.1–AC1.3.4), US1.4 (AC1.4.1–AC1.4.4), US1.5 (AC1.5.1), US1.6 (AC1.6.1–AC1.6.3, AC1.6.6); FR3–FR6, FR9, NFR1, NFR2, NFR4.

- [x] **Step 7 — Camada HTTP: rotas, SSE, estáticos e tratamento central de erros (implementar; depois testar)**
  - `src/http/static.ts`: servir `public/index.html` em `GET /`, `/styles.css` e `/app.js` com `Content-Type` correto, apenas de `public/` (sem path traversal), cache curto ou `no-cache`; headers de segurança básicos (`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, CSP `default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'`); nenhum arquivo fora de `public/` é servido.
  - `src/http/app.ts`: `createApp({ config, fetchImpl?, staticDir?, logger?, now? })` devolvendo `http.Server` (sem `listen`); rotas: `GET /health` → 200 `{"status":"ok"}` sem chamadas externas; `POST /api/chat` lê JSON com limite de corpo (ex.: 1 MB), valida com `validateChatPayload` (inválido → 400 `{"error":{"code":"invalid_request","message":"..."}}` sem chamar busca/LLM; JSON malformado → 400), em seguida responde 200 com headers SSE (`Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache, no-transform`, `Connection: keep-alive`, `X-Accel-Buffering: no`) e delega ao `handleChat`; aborta busca/LLM se o cliente fechar a conexão; rota desconhecida → 404 JSON seguro; erro não tratado → handler central devolve 500 JSON seguro sem stack/segredo (ou evento `error` se o SSE já começou); aplica o logger a toda requisição.
  - `src/server.ts`: composition root — carrega `.env` + `loadConfig(process.env)`, em erro de config imprime somente os nomes das variáveis ausentes/inválidas em `stderr` e sai com código 1; cria o servidor e escuta `config.port` logando a URL local sem segredos; graceful shutdown básico em `SIGINT`/`SIGTERM` (opcional e curto).
  - Implementar `tests/integration/http-server.test.ts` com servidor real em `127.0.0.1:0` e `fetchImpl` falso (sem rede real): `GET /` devolve HTML com “BuscaChat”, label acessível, botão “Pesquisar”, `lang="pt-BR"`, só assets locais e nenhuma chave; `/styles.css` e `/app.js` 200 e nenhuma chave em HTML/JS/headers/corpo; `GET /health` 200 `{"status":"ok"}` sem chamar `fetchImpl`; `POST /api/chat` inválidos (JSON malformado, `messages` vazio, última `assistant`, conteúdo só com espaços, 2.001 caracteres, papel inválido) → 400 JSON e zero chamadas externas; `POST /api/chat` válido → 200 `text/event-stream` com `sources` (máx. 5, URLs `http/https`), `token`s e `done` em ordem, busca chamada exatamente uma vez antes do LLM, prompt do LLM contém as fontes delimitadas; busca com zero resultados ainda chama LLM e emite `sources` com `noResults: true`; busca HTTP 500 → `event: error` e LLM não chamado; LLM HTTP 500 antes do primeiro token → `event: error`; quebra no meio do stream → tokens parciais + `event: error` sem `done`; logs capturados contêm método/rota/status/duração e não contêm chaves nem conteúdo das mensagens; rota desconhecida → 404 seguro. Rodar.
  - Mapa: US1.1 (AC1.1.1, AC1.1.2), US1.2 (AC1.2.4), US1.3 (AC1.3.1–AC1.3.4), US1.4 (AC1.4.4), US1.6 (AC1.6.1–AC1.6.6), US1.7 (AC1.7.1, AC1.7.3); FR1, FR4–FR9, NFR2, NFR4.

- [x] **Step 8 — Front-end: home, fio de conversa, streaming e estados (implementar; depois testar)**
  - `public/index.html`: `lang="pt-BR"`, `<title>BuscaChat</title>`, marca própria “BuscaChat” (sem nome, logotipo ou referência ao Google), `<form id="search-form">` com `<label for="question">` acessível, `<input id="question" name="question" maxlength="2000" autocomplete="off">`, botão “Pesquisar” com `data-testid="send-button"`, área de mensagem de validação com `role="alert"`, seção do fio de conversa com `aria-live="polite"`, sem modal ou tela de configuração de token; carrega apenas `/styles.css` e `/app.js` locais.
  - `public/styles.css`: visual limpo inspirado em buscador (fundo claro, tipografia legível, azul de acento), layout centralizado na home e compacto durante a conversa, responsivo até 360 px sem rolagem horizontal, `:focus-visible` visível, contraste mínimo 4,5:1 para texto e botão, estados visíveis de carregamento/streaming/erro (classe `is-streaming` no formulário/botão), estilo `.incomplete` para trecho parcial e `.sources` para fontes.
  - `public/app.js`: estado em memória apenas (sem `localStorage`/`sessionStorage`); validação no cliente (vazio/só espaços → mensagem; >2.000 caracteres → mensagem) sem chamar `fetch`; submissão via `fetch('/api/chat', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ messages: [...historico, { role:'user', content }] }) })`; bloqueia novo envio durante streaming e muda o botão para “Pesquisando...”/“Respondendo...” com `aria-busy`/`disabled`; lê o corpo incrementalmente com `res.body.getReader()` + `TextDecoder` e parser SSE de frames (`sources`, `token`, `done`, `error`); renderiza **todo** texto dinâmico (pergunta, resposta, títulos, URLs, mensagens de erro) com `textContent`/`createElement` (nunca `innerHTML` com dado dinâmico); valida URL de fonte com `new URL` e só cria `<a>` `http:`/`https:` com `target="_blank"` e `rel="noopener noreferrer"`; exibe até 5 fontes ou “Nenhum resultado da web foi encontrado.”; se `sources`/`token`/`error` chegar em erro HTTP não-2xx, mostra mensagem segura; ao `done`, adiciona pergunta e resposta ao histórico em memória e reabilita o campo; em `error` ou stream encerrado sem `done`, marca o trecho parcial como “Resposta incompleta”, exibe a mensagem de erro, não adiciona pergunta nem resposta parcial ao histórico e reabilita o campo; recarregar a página começa fio vazio.
  - Implementar `tests/integration/ui.test.ts` (estático, lendo `public/`): HTML tem `lang="pt-BR"`, “BuscaChat”, label associado ao input, botão “Pesquisar”, `maxlength="2000"`, só referências locais a `/styles.css` e `/app.js`, sem “Google”, sem modal/tela de token; `app.js` não usa `localStorage`/`sessionStorage`, usa `textContent`/`createElement` sem `innerHTML` com dado dinâmico, faz `fetch('/api/chat'` com leitura incremental (`getReader`), trata `sources`/`token`/`done`/`error`; `styles.css` contém `:focus-visible`, media query/responsividade para 360 px e paleta com contraste adequado (checagem objetiva dos pares de cor usados em texto/fundo). Rodar.
  - Mapa: US1.1 (AC1.1.1–AC1.1.3), US1.2 (AC1.2.1–AC1.2.3, AC1.2.5), US1.3 (AC1.3.1–AC1.3.5 na exibição), US1.4 (AC1.4.1–AC1.4.4), US1.5 (AC1.5.1–AC1.5.3), US1.6 (AC1.6.1–AC1.6.3, AC1.6.6), US1.7 (AC1.7.3); FR1–FR6, NFR2, NFR5, NFR6.

- [x] **Step 9 — Configuração de ambiente, build e CI**
  - Criar `.env.example` com `OPENROUTER_API_KEY=`, `OPENROUTER_MODEL=openrouter/free`, `OLLAMA_API_KEY=`, `PORT=3000`, `SEARCH_TIMEOUT_MS=30000`, `LLM_TIMEOUT_MS=60000` (sem segredos reais; comentários curtos em pt-BR).
  - Atualizar `.gitignore` (acrescentar após o bloco existente, sem removê-lo): `.env`, `node_modules/`, `coverage/`, `*.log`.
  - Criar `.github/workflows/ci.yml`: gatilhos `push` e `pull_request`; job `ci` com matrix `node-version: [20.x, 24.x]`, `actions/checkout`, `actions/setup-node` com cache npm, `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`.
  - Conferir que `npm run lint`, `npm run typecheck` e o comando de testes passam localmente com o Node portátil; não deixar `.env` real no repositório.
  - Mapa: US1.7 (AC1.7.2), US1.1 (AC1.1.1); FR7, NFR3, NFR6.

- [x] **Step 10 — Documentação inline e rastreabilidade**
  - Comentários/JSDoc curtos em pt-BR nas funções públicas de cada módulo (contrato de entrada/saída, erros tipados) e no topo de `public/app.js`; sem comentários supérfluos.
  - Gerar `aidlc/spaces/default/intents/261227-copilot-chat-wrapper/construction/code-generation/traceability.json` com `aidlc engine sensor-traceability --stage code-generation --output-path <caminho> --write-upstream`, apontar cada ID upstream para um arquivo real do workspace (implementação ou teste) e validar com o sensor até `pass: true`.
  - Escrever `code-summary.md` (arquivos criados/modificados, decisões, resumo de testes e executados, desvios do plano) — arquivos do estágio em `construction/code-generation/`, nunca na raiz.
  - Mapa: todos os requisitos e histórias US1.1–US1.7 (NFR3, rastreabilidade).

## Verificação final do estágio

- Rodar `lint`, `typecheck` e a suíte completa pelo comando registrado em `unit-test-instructions.md`; corrigir até tudo passar.
- Rodar `aidlc engine sensor-traceability --stage code-generation --output-path "aidlc/spaces/default/intents/261227-copilot-chat-wrapper/construction/code-generation/traceability.json"` e confirmar `pass: true`.
- Não fazer commit, push ou deploy nesta etapa (o usuário não pediu; deploy público está fora de escopo).
- Itens já fora de escopo (não implementar): login/contas, histórico persistente, seletor de modelos/provedores, modal de token, deploy público, imagens/voz/upload, i18n, analytics, cache/RAG/banco vetorial.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "poc",
  "test_strategy": "minimal",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:97bdefa0b0dfb6681c9f98e73e805644f4626c8f85c567117b7e777775aad8b5",
  "contract_sha256": "sha256:5b658c44eb383d5747fa81753fb83939c48af9b94d9994160fbfa50ef3dd5240"
}
```
