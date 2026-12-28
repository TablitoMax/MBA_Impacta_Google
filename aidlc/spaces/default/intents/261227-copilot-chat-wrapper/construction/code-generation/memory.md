<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-27T20:30:00Z — escopo `poc` sem units-generation: plano único de estágio (zero-Unit), 10 passos, sem `## Assumptions` porque nenhum elemento de modelo de dados novo é introduzido (sem banco/repositório).
- 2026-12-27T20:30:00Z — Testing Contract do motor manda `test-after` (estratégia Minimal, sem piso de cobertura no `poc`), apesar de NFR3 citar TDD; o contrato do motor é autoritativo nesta execução e cada camada implementa e depois testa.
- 2026-12-27T20:30:00Z — limite de 2.000 caracteres e não vazio valem só para a última mensagem do usuário; histórico `assistant` pode exceder 2.000 caracteres (fecha R-02/R-05 de user-stories e R-01 de requirements-analysis).
- 2026-12-27T20:30:00Z — falha de busca ou LLM vira evento SSE `error` seguro em pt-BR e encerra o stream sem `done`; stream parcial fica visível como incompleto e não entra no histórico (fecha R-06/R-07 de user-stories).
- 2026-12-27T20:30:00Z — `OPENROUTER_MODEL` sugerido em `.env.example` como `openrouter/free` (Free Models Router, preço 0 verificado na lista pública em 2026-12-27); Ollama Web Search em `POST https://ollama.com/api/web_search` com `Authorization: Bearer` (documentação oficial conferida em 2026-12-27).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-27T20:30:00Z — métodos de camada de dados/repositório não se aplicam (sem persistência); plano cobre configuração, domínio/chat, clientes externos, HTTP/API e front-end.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-27T20:30:00Z — `tsx` como loader de TypeScript em vez de type stripping nativo do Node 24: mantém compatibilidade com Node 20.6+ (NFR6), ao custo de uma devDependency extra.
- 2026-12-27T20:30:00Z — zero dependências de runtime (`node:http`, `fetch` global, `AbortController`) em vez de Express: menos superfície e mais controle sobre SSE/timeouts.
- 2026-12-27T20:30:00Z — front-end HTML/CSS/JS puro sem build: simples para o `poc`, testável por verificação estática na estratégia Minimal.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-27T20:30:00Z — `OLLAMA_API_KEY` e `OPENROUTER_API_KEY` reais ainda não foram validados; `openrouter/free` precisa ser confirmado no momento da demo.
