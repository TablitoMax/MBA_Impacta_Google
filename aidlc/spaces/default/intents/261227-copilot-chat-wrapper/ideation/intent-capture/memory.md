<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-27T21:27:26Z — "Parecer com o Google" foi interpretado como página inicial limpa com caixa de busca central (Q6 A) mais busca real na web com links e resposta em conversa (Q6 D); o app não fará busca de páginas próprias nem indexação.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-27T21:27:26Z — As perguntas de esclarecimento foram feitas em chat durante o modo Plano (sem escrita de arquivos); o arquivo de perguntas foi criado depois, com as respostas do usuário registradas como modo chat e quatro follow-ups abertos.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-27T21:27:26Z — Não troquei de plano por conta própria apesar de "entrega hoje" conflitar com 19 etapas/aprovações do mvp; a contradição foi levada ao usuário como follow-up (Q9).
- 2026-12-27T21:32:29Z — Usuário escolheu o plano poc (Q9 C) para caber na entrega de hoje; a troca foi feita pelo fluxo, mantendo a etapa de Intent Capture em andamento. Profundidade e estratégia de testes passaram de Standard para Minimal e a aprovação de plano foi desligada pelo escopo poc.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-27T21:27:26Z — Q9: manter o plano mvp ou trocar para express/poc/pular etapas, dada a entrega hoje.
- 2026-12-27T21:27:26Z — Q10: qual fonte de busca real usar (API com chave, DuckDuckGo HTML, plugin web da OpenRouter ou nenhuma).
- 2026-12-27T21:27:26Z — Q11: o usuário já tem chave da OpenRouter para a demo de hoje?
- 2026-12-27T21:27:26Z — Q12: qual é o enunciado/rubrica oficial da disciplina?
- 2026-12-27T21:32:29Z — Q13: "ollama" foi respondido como fonte da busca real (Q10), mas Ollama é runtime de modelos, não busca; confirmar se é modelo local no lugar da OpenRouter, busca web do Ollama, ou erro.
- 2026-12-27T21:32:29Z — Q14: confirmar se a chave da OpenRouter já existe; a resposta à Q11 só reafirmou o provedor.
- 2026-12-27T21:35:42Z — Q14 respondida como A: o usuário já tem a chave da OpenRouter pronta para usar.
- 2026-12-27T21:39:00Z — Q13 respondida como "ollama web search": a fonte de busca real do MVP será a Ollama Web Search API (ollama.com/api/web_search), que exige conta gratuita e chave de API próprias; o modelo continua vindo dos modelos gratuitos da OpenRouter, com chave já existente (Q14 A).
- 2026-12-27T21:42:00Z — Artefatos rascunhados (intent-statement.md, stakeholder-map.md) após confirmação do resumo consolidado; três premissas abertas registradas e levadas à Assumption Confirmation (conta/chave Ollama, suficiência dos limites gratuitos, nome/identidade visual).
- 2026-12-27T21:32:29Z — Q12 respondida como C: o enunciado só pede um app web funcional com LLM (a confirmar no enunciado oficial se houver).
