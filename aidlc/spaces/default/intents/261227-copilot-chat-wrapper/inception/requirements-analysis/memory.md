<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->

- 2026-12-27T22:05:00Z — Interpretação: não re-ask questions already answered in intent-capture (Q6/Q7/Q10/Q12/Q13); apenas lacunas necessárias para gerar requisitos testáveis e orientar Code Generation sem etapa de design: comportamento multi-turn da conversa, obrigatoriedade da busca web, nome/identidade visual, stack/front-end, streaming da resposta e local da demo.
- 2026-12-27T22:05:00Z — Tradeoff: 6 perguntas acima da faixa de referência Minimal (~2-4), porém todas bloqueiam requisitos testáveis ou o contrato do próximo estágio; perguntas não essenciais (limite de links, idioma da resposta, tratamento de erro) serão decididas com padrões documentados como premissas/requisitos não funcionais.
- 2026-12-27T22:25:00Z — Interpretação: o projeto de referência do professor em https://github.com/prof-emilio-resende/fit-es-intelli-web-dev é um repositório de material de aula (a1–a4); o exemplo que corresponde ao nosso enunciado é `a4/ai-generated` ("Copilot Search"): Node.js >=20.6 + Express (única dependência) + `public/index.html` estático com CSS/JS inline, SSE streaming, `messages` em memória (multi-turn na sessão, sem persistência), token GitHub via env/localStorage e modal de configurações, seletor de modelos gpt-4o; não tem busca web real, testes, CI nem arquitetura modular. O exemplo de testes do curso (`a4/blockchain`) usa `node --test` + TypeScript.
- 2026-12-27T22:25:00Z — Interpretação: a referência confirma que Node + Express + HTML/CSS/JS simples é aceito e alinhado ao gosto do professor; o app de referência inspira home estilo Google com marca própria ("Copilot"), resposta em streaming e conversa multi-turn na sessão; não deve ser copiado em estrutura (monolito single-file sem testes) nem em segurança (token no cliente/localStorage, sem validação/rate limit), e nossa busca web via Ollama + TDD/SDD modular vai além da referência.
- 2026-12-27T22:50:46Z — Interpretação: o usuário aprovou todas as recomendações da análise da referência ("tudo aprovado"). Respostas registradas: Q1=A (multi-turno na mesma sessão), Q2=A (busca web sempre antes do modelo), Q3=A (visual limpo inspirado no Google com marca própria, ex.: "BuscaChat"), Q4=A (TypeScript/Node + HTML/CSS/JS puro), Q5=B (streaming), Q6=A (demo local).
- 2026-12-27T22:50:46Z — Tradeoff/risco: busca obrigatória em toda pergunta adiciona latência e consumo dos limites gratuitos da Ollama Web Search; premissa de suficiência dos limites permanece válida até verificação. Multi-turno será mantido apenas em memória na sessão (sem persistência), compatível com a fronteira Q7 do intent-capture.
- 2026-12-27T22:55:00Z — Interpretação: o usuário confirmou o resumo consolidado com "Looks correct" (recibo 3be0003a...); gerados requirements.md (FR1–FR9, NFR1–NFR6, restrições, premissas, fora de escopo, questões em aberto) e traceability.json. Questões em aberto registradas: modelo gratuito específico da OpenRouter, Node.js ausente no PATH e validação da chave/limite da Ollama Web Search.
