# Avaliação de User Stories — BuscaChat

Documento derivado de `requirements.md` e das respostas das perguntas de User Stories.

## Decisão

**Execute** — gerar personas, histórias, critérios de aceite e rastreabilidade.

## Justificativa

O BuscaChat é uma aplicação web com interface visível e fluxo de interação próprio (página inicial, envio de pergunta, fontes, resposta em streaming, conversa multi-turno e tratamento de erros). As histórias fatiam a jornada do Visitante em incrementos verticais testáveis, dão critérios de aceite em Dado/Quando/Então para a abordagem TDD e mantêm a rastreabilidade de cada requisito `FR1`–`FR9` e `NFR1`–`NFR6` de `requirements.md` até os testes.

## Fatores considerados

- **Tipo de projeto:** aplicação web greenfield, construída do zero.
- **Escopo voltado ao usuário:** página inicial com busca, campo de pergunta, fontes clicáveis, streaming, fio de conversa e mensagens de erro/validação.
- **Sinais de complexidade:** duas integrações externas (Ollama Web Search e OpenRouter), streaming SSE, conversa multi-turno em memória e vários caminhos de erro.
- **Personas:** uma única persona (Visitante), definida em `personas.md` (resposta Q1).
- **Profundidade do POC:** Minimal — histórias curtas, sem épicos nem sub-histórias.
- **Priorização:** MoSCoW — todas as 7 histórias são Must Have porque o POC inteiro é o MVP de hoje (resposta Q2); itens fora do escopo estão listados como Won't Have (this time).

## Áreas onde as histórias agregam mais valor

- Fatiar a jornada do Visitante em 7 histórias (`US1.1`–`US1.7`), todas Must Have, formando a fronteira do MVP.
- Critérios de aceite verificáveis cobrindo caminho feliz, limites e caminhos de erro.
- Rastreabilidade requisito → história → critério de aceite em `traceability.json`.

## Alternativas descartadas

- **Pular a etapa:** descartada pelo usuário, que escolheu adicionar User Stories ao plano.
- **Uma história por requisito funcional (FR1–FR9):** descartada na Q2; a opção escolhida foi quebrar por passo da jornada do usuário, de 5 a 8 histórias.
- **Poucas histórias grossas (3 a 4):** descartada na Q2 por esconder critérios de aceite e dificultar o teste.
- **MoSCoW com Should/Could:** descartada na Q2; como o escopo já está fechado no POC, todas as histórias são Must Have e o que não entra vira Won't Have.
