# Requisitos — BuscaChat (Aplicação Web de Busca com LLM)

## Análise de Intenção

Este documento deriva da declaração de intenção da etapa anterior (`intent-statement`) e das respostas das perguntas de Requirements Analysis. O objetivo é construir uma aplicação web simples que se pareça com o Google — página inicial limpa com caixa de busca central — mas que funcione como um chatbot inteligente apoiado em busca real na web: o usuário faz uma pergunta, o sistema consulta a Ollama Web Search, usa os resultados como contexto e devolve uma resposta em streaming gerada por um modelo gratuito da OpenRouter, com os links das fontes [Q1][Q4][Q6][Q10][Q11][Q13] do intent-capture.

Além de atender ao enunciado acadêmico (aplicação web funcional com LLM), o trabalho precisa comprovar engenharia de software: TDD, SDD tático, monolito modular com bounded context flat, sem superengenharia, seguindo KISS e YAGNI [desc][Q3 do intent-capture]. A entrega é hoje, com escopo livre, demo local e apenas o professor/banca como usuário da demonstração [Q2][Q4][Q8 do intent-capture].

## Requisitos Funcionais

### FR1 — Página inicial com marca própria e busca central

**Descrição:** a aplicação deve exibir uma página inicial limpa, em português do Brasil, com o nome próprio "BuscaChat" (sem usar o nome ou logotipo do Google), um campo de texto central para a pergunta e um botão "Pesquisar".

**Critérios de aceite:**
- **Dado** que o usuário abre a aplicação em `http://localhost:<porta>/`, **quando** a página carrega, **então** ela exibe o título "BuscaChat", um campo de busca com label acessível e o botão "Pesquisar", sem referências à marca Google.
- **Dado** que a página está carregada, **quando** o usuário digita uma pergunta e pressiona Enter ou clica em "Pesquisar", **então** a pergunta é submetida.

### FR2 — Validação da pergunta

**Descrição:** o sistema deve rejeitar perguntas vazias, compostas apenas de espaços ou acima de 2.000 caracteres, exibindo uma mensagem de validação e sem disparar busca nem chamada ao LLM.

**Critérios de aceite:**
- **Dado** o campo de busca vazio ou com apenas espaços, **quando** o usuário tenta enviar, **então** nenhuma requisição à busca ou ao LLM é feita e uma mensagem de erro de validação é exibida.
- **Dado** uma pergunta com 2.000 caracteres, **quando** o usuário envia, **então** ela é aceita.
- **Dado** uma pergunta com 2.001 caracteres, **quando** o usuário tenta enviar, **então** ela é rejeitada com mensagem de validação e nenhuma requisição externa é feita.

### FR3 — Conversa com vários turnos na mesma sessão

**Descrição:** a aplicação deve manter um fio de conversa na mesma sessão da página, anexando cada nova pergunta e resposta em ordem. Cada nova pergunta envia ao backend o histórico da conversa até aquele ponto. O fio existe apenas em memória na página: recarregar ou fechar a página o descarta, sem gravar histórico em `localStorage`, banco ou servidor.

**Critérios de aceite:**
- **Dado** que o usuário fez a pergunta P1 e recebeu a resposta R1, **quando** faz a pergunta P2, **então** o fio exibe P1, R1, P2 e a nova resposta R2 em ordem, e o backend recebe o histórico incluindo P1 e R1 junto com P2.
- **Dado** um fio de conversa existente, **quando** o usuário recarrega a página, **então** o fio aparece vazio e nenhuma mensagem anterior é restaurada.

### FR4 — Busca real na web antes de toda resposta

**Descrição:** para toda pergunta, o backend deve consultar a Ollama Web Search antes de chamar o LLM, usando a pergunta atual como consulta, e usar os resultados (título, URL e conteúdo de resumo) como contexto da resposta. A resposta deve exibir até 5 fontes com título e link clicável (abrindo em nova aba). Se a busca retornar zero resultados, o fluxo continua com o LLM e a interface informa que nenhum resultado da web foi encontrado.

**Critérios de aceite:**
- **Dado** uma pergunta válida e a Ollama Web Search retornando 3 resultados, **quando** o usuário envia a pergunta, **então** o backend consulta a busca exatamente uma vez para a pergunta, envia os resultados ao LLM como contexto e a resposta exibe até 3 fontes com título e URL.
- **Dado** uma pergunta válida e a busca retornando 10 resultados, **quando** a resposta é exibida, **então** no máximo 5 fontes são listadas, com a URL abrindo em nova aba.
- **Dado** uma busca com zero resultados, **quando** o fluxo termina, **então** o LLM ainda responde e a interface informa que nenhum resultado da web foi encontrado.

### FR5 — Resposta do LLM em streaming via OpenRouter

**Descrição:** o backend deve chamar a OpenRouter com um modelo gratuito configurado por variável de ambiente, enviando o histórico da sessão e o contexto da busca, e transmitir a resposta em streaming (SSE) para o navegador. O front-end deve renderizar os tokens incrementalmente na mensagem do assistente e manter a resposta completa no fio ao concluir. Um novo turno só pode ser enviado quando a resposta anterior terminar ou falhar.

**Critérios de aceite:**
- **Dado** uma pergunta válida, **quando** o backend recebe os chunks do provedor, **então** o navegador exibe cada trecho de texto incrementalmente na mensagem do assistente, sem esperar a resposta completa.
- **Dado** que o streaming terminou com sucesso, **quando** o usuário envia uma nova pergunta, **então** a resposta anterior permanece visível no fio e a nova requisição inclui esse histórico.
- **Dado** um streaming em andamento, **quando** o usuário tenta enviar outra pergunta, **então** o envio fica bloqueado até a conclusão ou falha.

### FR6 — Tratamento de erros e tempos limite

**Descrição:** falhas na configuração, na busca ou no LLM (HTTP inválido, erro de rede, timeout ou resposta malformada) devem produzir uma mensagem de erro compreensível no fio da conversa, sem derrubar a aplicação, sem expor chaves, cabeçalhos ou stack traces, e permitindo ao usuário tentar novamente. Os tempos limite padrão são 30 segundos para a busca e 60 segundos para a primeira resposta do LLM, configuráveis por variável de ambiente.

**Critérios de aceite:**
- **Dado** que a Ollama Web Search retorna HTTP 500 ou excede o tempo limite, **quando** o usuário envia uma pergunta, **então** a interface exibe uma mensagem de erro compreensível, o LLM não é chamado e o campo volta a aceitar uma nova tentativa.
- **Dado** que a OpenRouter falha ou expira antes do primeiro token, **quando** o streaming está em andamento, **então** a interface exibe uma mensagem de erro, a aplicação permanece respondendo e a pergunta pode ser reenviada.
- **Dado** que falta uma variável de ambiente obrigatória, **quando** o servidor inicia ou a requisição chega, **então** a resposta é uma mensagem de configuração inválida, sem citar o valor de nenhuma chave.

### FR7 — Configuração e segredos no servidor

**Descrição:** as integrações devem ser configuradas por variáveis de ambiente lidas somente no backend: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OLLAMA_API_KEY` e `PORT` (opcional, padrão 3000), com tempos limite opcionais `SEARCH_TIMEOUT_MS` e `LLM_TIMEOUT_MS`. Nenhuma chave deve aparecer no navegador, em HTML/JS, em respostas HTTP ou em logs. Não deve existir interface de configuração de token. O repositório deve incluir `.env.example` e ignorar `.env` no Git.

**Critérios de aceite:**
- **Dado** que o servidor está configurado por `.env`, **quando** o navegador carrega qualquer página ou endpoint, **então** nenhuma chave de API aparece no HTML, no JavaScript, nos cabeçalhos ou no corpo das respostas.
- **Dado** o repositório clonado sem `.env`, **quando** alguém lê `.env.example`, **então** encontra os nomes de todas as variáveis obrigatórias e opcionais sem valores reais, e `.gitignore` exclui `.env`.

### FR8 — Verificação de saúde

**Descrição:** o backend deve expor `GET /health`, que responde HTTP 200 com `{"status":"ok"}` quando o processo está saudável, sem chamar serviços externos.

**Critérios de aceite:**
- **Dado** o servidor rodando, **quando** se faz `GET /health`, **então** a resposta é HTTP 200 com `{"status":"ok"}` mesmo que OpenRouter ou Ollama estejam indisponíveis.

### FR9 — Contrato HTTP do chat (streaming)

**Descrição:** o backend deve expor `POST /api/chat` aceitando JSON `{"messages":[{"role":"user"|"assistant","content":"..."}]}` e respondendo `text/event-stream` (SSE) com eventos distintos para fontes da busca, tokens da resposta, conclusão (`done`) e erro (`error`). Requisições inválidas (JSON malformado, lista vazia, papel inválido, conteúdo vazio ou acima de 2.000 caracteres) devem retornar HTTP 400 com JSON de erro sem chamar serviços externos.

**Critérios de aceite:**
- **Dado** um corpo válido com a última mensagem `role: "user"`, **quando** o cliente chama `POST /api/chat`, **então** recebe HTTP 200 com `Content-Type: text/event-stream` e eventos `sources`, `token`, `done` em ordem.
- **Dado** um JSON malformado ou `messages` vazio, **quando** o cliente chama `POST /api/chat`, **então** recebe HTTP 400 com JSON de erro descrevendo o problema de validação, sem chamar Ollama ou OpenRouter.

## Requisitos Não-Funcionais

### NFR1 — Desempenho

O backend não deve armazenar em buffer a resposta do LLM: cada token recebido da OpenRouter deve ser encaminhado ao navegador assim que chegar. Em ambiente local, excluindo a latência dos provedores externos, a latência adicional do backend deve ser de no máximo 200 ms por requisição (p95). A página inicial deve usar apenas arquivos locais de CSS e JavaScript, sem dependências externas de terceiros.

### NFR2 — Segurança

Segredos devem existir apenas em variáveis de ambiente no servidor e nunca ser expostos no navegador, em logs ou em mensagens de erro. Toda entrada deve ser validada no limite do servidor (tipo JSON, papéis permitidos, tamanho e conteúdo não vazio). Todo texto exibido no navegador (pergunta, resposta do modelo, títulos, URLs e mensagens de erro) deve ser inserido com escape/sanitização contra XSS. URLs de fontes só podem ser renderizadas como links se usarem `http:` ou `https:`. Nenhum dado de conversa pode ser gravado em disco.

### NFR3 — Qualidade, testes e manutenibilidade

A implementação deve seguir TDD (testes falhando antes da implementação) e SDD tático, em monolito modular com bounded context flat. A suíte deve conter testes automatizados de unidade e de integração HTTP com os provedores externos simulados, executáveis por `npm test` (Node test runner com suporte a TypeScript) e acompanhados de lint e verificação de tipos. O repositório deve ter CI no GitHub Actions executando lint, typecheck e testes a cada push e pull request, com a suíte verde como critério de conclusão. As dependências devem ser mínimas, justificadas e sem framework de front-end ou build.

### NFR4 — Confiabilidade e observabilidade

O servidor deve registrar em log cada requisição (método, rota, status e duração) sem registrar segredos nem o conteúdo completo das mensagens. Erros internos devem ser capturados por um middleware/tratador central e convertidos em respostas seguras. O processo deve falhar de forma explícita na inicialização se variáveis obrigatórias estiverem ausentes, indicando apenas os nomes ausentes.

### NFR5 — Usabilidade e acessibilidade

A interface deve ser em pt-BR, responsiva a partir de 360 px de largura, com campo de busca e botão rotulados (`label`/`aria-label`), foco visível, navegação por teclado, contraste mínimo de 4,5:1 para texto e estados visíveis de carregamento, streaming e erro. Durante o streaming, o botão de envio deve indicar que a resposta está em andamento.

### NFR6 — Compatibilidade

O backend deve rodar em Node.js 20.6 ou superior com módulos ES (`type: module`). O front-end deve funcionar nas versões atuais de Chrome, Edge, Firefox e Safari com suporte a `fetch` e leitura incremental do corpo da resposta. A demo roda em `localhost` sem deploy público.

## Restrições

- **Prazo e processo:** a entrega é hoje, escopo livre, sob o escopo de trabalho `poc` (4 etapas, sem etapas de design, profundidade e estratégia de testes Minimal) [Q4][Q9 do intent-capture].
- **Fronteira de produto:** ficam fora desta primeira versão contas de usuário, login/multiusuário, histórico persistente entre sessões e múltiplos provedores/modelos ou comparação lado a lado; o software deve ser o mais simples e funcional possível [Q7 do intent-capture].
- **Stack decidida:** TypeScript/Node.js no backend (monolito modular, bounded context flat) + HTML/CSS/JS puro servido pelo próprio backend, sem React nem etapa de build no front-end [Q4 desta etapa].
- **Modo da conversa:** multi-turno na mesma sessão, apenas em memória da página [Q1 desta etapa].
- **Busca web:** obrigatória em toda pergunta, via Ollama Web Search (`ollama.com/api/web_search`) [Q2 desta etapa][Q10][Q13 do intent-capture].
- **Resposta:** streaming incremental via OpenRouter usando um modelo gratuito fixo configurado por ambiente [Q5 desta etapa][Q5][Q11][Q14 do intent-capture].
- **Visual:** página limpa inspirada no Google com marca própria ("BuscaChat"), sem usar nome ou logotipo Google [Q3 desta etapa][Q6 do intent-capture].
- **Demo local:** `localhost`, sem deploy público; entrega = código + demonstração [Q6 desta etapa][Q8 do intent-capture].
- **Engenharia:** TDD, SDD tático, monolito modular com bounded context flat, KISS/YAGNI, sem superengenharia [desc].
- **Repositório e CI:** código no repositório GitHub `TablitoMax/MBA_Impacta_Google`, com GitHub Actions executando lint, typecheck e testes [Q3 do intent-capture].
- **Runtime:** Node.js 20.6+ precisa estar disponível na máquina para desenvolvimento, testes e demo; não foi encontrado `node` no PATH desta máquina até a análise de requisitos e deverá ser instalado (por exemplo, versão portátil) antes da construção.
- **Referência do professor:** o exemplo `a4/ai-generated` ("Copilot Search") do repositório `prof-emilio-resende/fit-es-intelli-web-dev` serve apenas como inspiração de UI e fluxo (home estilo Google, chat multi-turno, SSE, Node/Express); não deve ser copiado em estrutura single-file sem testes nem em segurança (token no cliente).

## Premissas

- **A1:** existirá uma conta gratuita na Ollama com chave de API válida antes da demonstração; a fonte de busca foi confirmada, mas a credencial ainda não foi verificada [assumption herdada do intent-capture].
- **A2:** os limites gratuitos dos modelos da OpenRouter e da Ollama Web Search serão suficientes para a demonstração de hoje; a chave da OpenRouter já existe, mas o limite diário não foi verificado [assumption herdada do intent-capture].
- **A3:** existe pelo menos um modelo gratuito da OpenRouter disponível e estável para a conta/chave durante a demo; o identificador exato do modelo será definido na configuração da construção.
- **A4:** o nome "BuscaChat" é um nome de trabalho aprovado como exemplo de marca própria e pode ser alterado sem impacto técnico.
- **A5:** a demonstração ocorre na máquina do autor, com acesso à internet para OpenRouter e Ollama, e sem exposição pública do servidor.

## Fora de Escopo

- Login, contas de usuário, multiusuário ou qualquer autenticação/autorização.
- Histórico persistente entre sessões: banco de dados, arquivos, `localStorage`/`sessionStorage` para mensagens, ou qualquer persistência no servidor.
- Múltiplos provedores ou múltiplos modelos, seletor de modelos, comparação lado a lado ou fallback entre provedores.
- Interface de configuração de token/chaves (modal de configurações) — configuração apenas por `.env` no servidor.
- Deploy público, HTTPS, domínio próprio ou pipeline de deploy.
- Busca por imagem, voz ou upload de arquivos; streaming de fontes; tradução/i18n; analytics; compartilhamento de conversa.
- Cache persistente de resultados de busca, índice local (RAG) ou banco vetorial.
- Copiar a arquitetura, o código ou as práticas de segurança do projeto de referência do professor.

## Questões em Aberto

- **QA1:** qual modelo gratuito específico da OpenRouter será fixado em `OPENROUTER_MODEL`? (definir na construção conforme disponibilidade do free tier; se nenhum estiver disponível na conta, a demo fica bloqueada).
- **QA2:** Node.js não foi encontrado no PATH da máquina; confirmar ou instalar um runtime Node.js 20.6+ (ex.: distribuição portátil) antes de executar testes e a demo.
- **QA3:** a chave da Ollama Web Search ainda não foi verificada; validar a credencial e o limite gratuito antes da demonstração (premissa A1/A2).
