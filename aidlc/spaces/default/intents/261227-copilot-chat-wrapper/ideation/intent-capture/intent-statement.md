# Declaração de Intenção — Aplicação Web de Busca com LLM em Interface Estilo Google

## Problem Statement

O trabalho é um exercício acadêmico de MBA em engenharia de software: construir uma aplicação web que se parece com o Google, mas que é, na prática, um wrapper de chatbot inteligente sobre uma API de LLM [desc] [Q1]. O objetivo central combina demonstrar engenharia de software (TDD, SDD tático, monolito modular com bounded context flat, sem superengenharia, seguindo KISS e YAGNI) e servir como ferramenta pessoal de consulta com uma interface de busca mais limpa; a utilidade real é secundária ao exercício acadêmico [Q1] [desc].

A premissa original de integrar a API do GitHub Copilot foi substituída, com confirmação do usuário, por qualquer API gratuita da OpenRouter para o modelo [Q5] [Q11]. A resposta é dada por um LLM e apoiada em busca real na web: o app deve fazer pesquisas e devolver links com um resumo em formato de conversa, como uma simulação de um Google em aplicação web [Q4] [Q6].

O enunciado, como relatado pelo usuário, pede apenas uma aplicação web funcional com LLM, sem outros detalhes [Q12].

## Target Customer

- **Usuário da demonstração:** o professor/a banca avaliadora, que vai usar o aplicativo durante a entrega [Q2].
- **Usuário pessoal:** o próprio autor, que quer uma ferramenta pessoal de consulta com interface de busca mais limpa [Q1].
- **Valor entregue:** uma pergunta feita na página inicial vira resposta do modelo no navegador, apoiada em resultados reais da web (links + resumo) [Q3] [Q6].

## Success Metrics

- **Demo ponta a ponta:** pergunta na página → resposta do modelo aparecendo no navegador [Q3].
- **Evidência de engenharia:** repositório com testes verdes, CI ativo e histórico/artefatos que comprovem TDD e SDD [Q3].
- **Rubrica:** atender integralmente à rubrica da disciplina [Q3].
- **Avaliação:** o professor só avalia no final; a entrega combinada é código + demo [Q8].

## Initiative Trigger

- **Prazo:** a entrega é hoje, com escopo livre [Q4].
- **Contexto acadêmico:** disciplina de MBA em engenharia de software cujo enunciado pede um app web funcional com LLM [desc] [Q12].
- **Custo zero:** a solução usa os modelos gratuitos da OpenRouter como provedor de LLM, com chave já existente, e a busca web via Ollama Web Search [Q5] [Q11] [Q13] [Q14].
- **Processo enxuto:** para caber no prazo, o trabalho segue o plano `poc` — 4 etapas, 4 aprovações, sem etapas de design, profundidade e estratégia de testes Minimal [Q9].

## Initial Scope Signal

- **Escopo selecionado pelo fluxo de trabalho (workflow-selected):** `poc` — 4 etapas e 4 aprovações, sem etapas de design [scope].

- **Fronteira do produto confirmada pelo usuário:** a primeira versão não terá contas de usuário, multiusuário ou login; não terá histórico persistente de conversas entre sessões; e não terá vários provedores/modelos nem comparação lado a lado; o software deve ser o mais simples e funcional possível [Q7].

- Aplicação web com página inicial limpa e caixa de busca central; a resposta vem em formato de conversa [Q6] [Q4].
- Busca real na web integrada ao chat, com links e resumo [Q6], usando a Ollama Web Search como fonte dos resultados [Q10] [Q13].
- Respostas geradas por modelos gratuitos da OpenRouter, com chave de API já existente [Q11] [Q14].
- Entrega: código + demonstração [Q8].

## Assumptions & Open Questions

- [assumption] Existe (ou será criada antes da demonstração) uma conta gratuita na Ollama com chave de API para a busca web; a resposta à pergunta 13 confirmou a fonte de busca, mas não a credencial.
- [assumption] Os limites gratuitos dos modelos da OpenRouter e da Ollama Web Search são suficientes para a demonstração de hoje; a chave da OpenRouter já existe [Q14], mas o limite diário de requisições não foi verificado.
- [assumption] O nome e a identidade visual do aplicativo ainda não foram definidos, incluindo se haverá referência explícita à marca Google; "parecer com o Google" foi confirmado como página inicial limpa com caixa de busca central [Q6].
