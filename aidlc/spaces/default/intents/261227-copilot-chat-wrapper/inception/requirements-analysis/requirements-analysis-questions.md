# Requirements Analysis — Perguntas e Respostas

## Q1. [Produto] Como a conversa se comporta dentro da mesma sessão?

O escopo já confirma "página inicial limpa com caixa de busca central" e "resposta em formato de conversa", sem histórico persistente entre sessões [Q6][Q7] do intent-capture. Falta definir o comportamento do fio de conversa enquanto a página está aberta; isso muda o contrato do backend e o estado do front-end.

- A. Conversa com vários turnos na mesma sessão: cada nova pergunta continua o mesmo fio e a resposta pode usar o contexto das mensagens anteriores; o histórico se perde ao recarregar ou fechar a página.
- B. Uma pergunta por vez: cada busca zera a conversa anterior e responde apenas à pergunta atual.
- C. Conversa visual com vários turnos, mas cada resposta usa somente a pergunta atual (o modelo não recebe o contexto anterior).
- X. Other (please specify)

[Answer]: A — 2026-12-27T22:50:46Z — **Mode:** guide

## Q2. [Produto] Quando a busca real na web deve acontecer?

O app precisa fazer busca real na web (links + resumo) integrada ao chat [Q6][Q10][Q13] do intent-capture. Preciso saber se a busca é obrigatória em toda pergunta ou condicional.

- A. Sempre: para toda pergunta o app consulta a Ollama Web Search antes de chamar o modelo e usa os resultados como base da resposta, exibindo os links.
- B. Sob demanda: o modelo decide se precisa buscar; perguntas simples são respondidas sem busca (exige orquestração de ferramentas pelo modelo, mais complexo).
- C. Somente quando o usuário marcar uma opção "pesquisar na web" na interface.
- X. Other (please specify)

[Answer]: A — 2026-12-27T22:50:46Z — **Mode:** guide

## Q3. [Produto] Qual nome e identidade visual o aplicativo deve ter?

"Parecer com o Google" foi confirmado como página inicial limpa com caixa de busca central [Q6] do intent-capture, e o nome/identidade visual ficaram como premissa em aberto. Preciso fixar o que aparece na página.

- A. Visual limpo inspirado no Google (fundo claro, caixa de busca central e botão "Pesquisar"), com nome próprio diferente de "Google" (ex.: "BuscaChat") — posso sugerir um nome se você deixar em aberto.
- B. Usar explicitamente o nome e/ou logotipo do Google, apenas para fins acadêmicos.
- C. Título neutro, ex.: "Busca com IA", sem tentar imitar a marca Google.
- X. Other (please specify)

[Answer]: A — 2026-12-27T22:50:46Z — **Mode:** guide

## Q4. [Engenharia] Qual stack e formato de front-end usar?

O enunciado pede aplicação web funcional com LLM [Q12] do intent-capture; as restrições de engenharia são monolito modular, bounded context flat, TDD, SDD tático, KISS/YAGNI [desc]. A escolha de stack precisa ficar registrada como restrição de requisito, pois o próximo estágio é Code Generation e não há etapa de design.

- A. TypeScript/Node.js no backend (monolito modular) + HTML/CSS/JS puro servido pelo próprio backend — menos dependências e mais simples de testar.
- B. TypeScript/Node.js no backend + front-end React (ex.: Vite) — ecossistema mais familiar, porém mais dependências e build.
- C. Python (ex.: FastAPI) no backend + HTML/CSS/JS puro.
- D. Python (ex.: FastAPI) no backend + React (ex.: Vite).
- X. Other (please specify)

[Answer]: A — 2026-12-27T22:50:46Z — **Mode:** guide

## Q5. [Engenharia] Como a resposta do modelo deve aparecer no navegador?

Isso afeta o contrato HTTP entre front-end e backend (streaming versus resposta única) e o esforço de testes.

- A. Resposta completa: o app mostra um indicador de carregamento e exibe o texto final de uma vez — mais simples.
- B. Streaming: os tokens aparecem conforme o modelo gera, via SSE/streaming da OpenRouter.
- X. Other (please specify)

[Answer]: B — 2026-12-27T22:50:46Z — **Mode:** guide

## Q6. [Operações] Onde a aplicação precisa rodar para a demonstração de hoje?

A entrega é hoje e o professor só avalia no final [Q8] do intent-capture; preciso saber se a demo será local ou por URL pública, pois isso muda entrega, CI e deploy.

- A. Local: `localhost` na máquina do autor durante a demonstração, sem deploy público.
- B. Local + deploy público em URL gratuita acessível pela banca.
- X. Other (please specify)

[Answer]: A — 2026-12-27T22:50:46Z — **Mode:** guide

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
