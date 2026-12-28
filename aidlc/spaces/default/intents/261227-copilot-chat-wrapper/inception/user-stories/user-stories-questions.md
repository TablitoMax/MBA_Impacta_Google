# User Stories — Plano de Histórias e Perguntas

## Plano de Histórias

- **Abordagem de personas:** persona principal única, o Visitante (pessoa que abre o app no navegador durante a demo), coerente com o escopo confirmado de uso local, sessão única e sem login [Q7 do intent-capture][Q6 da análise de requisitos]. A confirmar se o professor/avaliador também deve virar persona.
- **Formato das histórias:** "Como [persona], quero [ação], para que [benefício]", com critérios de aceite em Dado/Quando/Então, IDs estáveis `US{g}.{seq}` e `AC{g}.{seq}.{critério}`, e verificação dos critérios INVEST.
- **Priorização:** MoSCoW (Must Have / Should Have / Could Have / Won't Have), informando a fronteira do MVP do POC.
- **Quebra das histórias:** fatias verticais por passo da jornada do usuário (abrir a home → perguntar → ver fontes e resposta em streaming → continuar a conversa → tratar falhas), mapeadas aos requisitos `FR1`–`FR9` e `NFR1`–`NFR6` de `requirements.md`.
- **Rastreabilidade:** `traceability.json` ligará cada `FR` e `NFR` de requirements-analysis às histórias e critérios correspondentes.

## Q1. [Produto] Quem são as personas das histórias?

O app tem um único tipo de usuário confirmado: uma pessoa que abre a página no navegador durante a demo, sem login e sem histórico persistente [Q7 do intent-capture]. Isso define quem aparece como "Como [persona]" em cada história.

- A. Uma persona principal: o Visitante — a pessoa que abre o app no navegador durante a demonstração, sem login e em sessão única.
- B. Duas personas: o Visitante e o Professor/Avaliador que assiste à demo (o avaliador teria histórias próprias voltadas a conseguir avaliar o critério de sucesso).
- C. Outra composição de personas (descreva em Other).
- X. Other (please specify)

[Answer]: A — 2026-12-27T23:04:56Z — **Mode:** guide

## Q2. [Produto] Como quebrar e priorizar as histórias do POC?

Preciso fixar a granularidade e a priorização antes de gerar `stories.md`; isso define quantas histórias e critérios de aceite serão produzidos e como o próximo estágio (Code Generation) vai usá-las.

- A. Por passo da jornada do usuário (home → pergunta → fontes e resposta em streaming → conversa multi-turno), de 5 a 8 histórias, todas Must Have — o POC inteiro é o MVP de hoje.
- B. Pelos mesmos passos da jornada, de 5 a 8 histórias, mas com MoSCoW separando Must Have de Should Have/Could Have e um item Won't Have documentado.
- C. Uma história por requisito funcional (FR1 a FR9 de `requirements.md`), espelhando os requisitos, com prioridade MoSCoW.
- D. Poucas histórias mais grossas (3 a 4), agrupadas por área (buscar/perguntar, conversar, erros).
- X. Other (please specify)

[Answer]: A — 2026-12-27T23:04:56Z — **Mode:** guide

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
