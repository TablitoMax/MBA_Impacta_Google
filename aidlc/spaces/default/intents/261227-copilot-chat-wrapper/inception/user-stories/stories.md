# User Stories — BuscaChat

Histórias derivadas de `requirements.md`, da persona definida em `personas.md` e das respostas Q1/Q2 de `user-stories-questions.md`.

- **Formato:** "Como [persona], quero [ação], para que [benefício]" com critérios de aceite em Dado/Quando/Então.
- **Persona:** Visitante (única persona).
- **Quebra:** fatias verticais por passo da jornada do usuário.
- **Priorização:** MoSCoW — todas as histórias abaixo são **Must Have**; a fronteira do MVP do POC é o conjunto completo `US1.1`–`US1.7`. Itens explicitamente fora do MVP estão na seção **Won't Have (this time)**.
- **Rastreabilidade:** cada história liga requisitos `FR`/`NFR` de `requirements.md`; o mapa completo está em `traceability.json`.

## História 1 — Abrir e perguntar

### US1.1 — Abrir a página inicial e enviar uma pergunta

- **Prioridade:** Must Have
- **História:** Como Visitante, quero abrir uma página inicial limpa com a marca BuscaChat e uma caixa de busca central, para que eu saiba de imediato onde digitar minha pergunta e possa enviá-la.
- **Critérios de aceite:**
  - **AC1.1.1:** Dado que abro `http://localhost:<porta>/`, quando a página carrega, então vejo o título "BuscaChat", um campo de busca com label acessível e o botão "Pesquisar", em pt-BR, sem nome ou logotipo do Google.
  - **AC1.1.2:** Dado que a página está carregada, quando digito uma pergunta não vazia e pressiono Enter ou clico em "Pesquisar", então a pergunta é submetida e o fio de conversa da sessão é exibido.
  - **AC1.1.3:** Dado que estou em uma janela de 360 px de largura, quando a página carrega, então o campo e o botão permanecem visíveis e operáveis, com navegação por teclado e foco visível.
- **INVEST:** Independente (não exige backend pronto para ser demonstrada com dados simulados), negociável, valiosa para o Visitante, estimável, pequena e testável.
- **Dependências e relações:** origem em FR1, NFR5 e NFR6; habilita US1.2, US1.3, US1.4 e US1.5 (todas começam na home).

### US1.2 — Validar a pergunta antes de enviar

- **Prioridade:** Must Have
- **História:** Como Visitante, quero que o app recuse perguntas vazias ou longas demais com uma mensagem clara, para que eu corrija o texto sem gastar buscas nem respostas do modelo à toa.
- **Critérios de aceite:**
  - **AC1.2.1:** Dado o campo vazio ou contendo apenas espaços, quando tento enviar, então uma mensagem de validação é exibida e nenhuma requisição é feita à busca ou ao modelo.
  - **AC1.2.2:** Dado uma pergunta com 2.000 caracteres, quando envio, então ela é aceita e o fluxo continua normalmente.
  - **AC1.2.3:** Dado uma pergunta com 2.001 caracteres, quando tento enviar, então uma mensagem de validação é exibida e nenhuma requisição é feita à busca ou ao modelo.
  - **AC1.2.4:** Dado uma chamada direta a `POST /api/chat` com corpo inválido (JSON malformado, `messages` vazio, papel inválido, conteúdo vazio ou acima de 2.000 caracteres na última mensagem, ou última mensagem com papel `assistant`), quando a requisição chega, então a resposta é HTTP 400 com JSON de erro e nenhuma chamada à busca ou ao modelo é feita.
  - **AC1.2.5:** Dado um histórico com uma resposta do assistente acima de 2.000 caracteres seguida de uma nova pergunta válida, quando envio a nova pergunta, então ela é aceita e o histórico completo é enviado ao backend.
- **INVEST:** Independente, negociável, valiosa (evita desperdício e erro), estimável, pequena e testável nos limites 2.000/2.001 e no contrato HTTP.
- **Dependências e relações:** origem em FR2 e FR9; regra de limite distinta para pergunta do usuário e respostas do histórico (esclarece a revisão R-01 de requirements-analysis).

## História 2 — Buscar na web e responder

### US1.3 — Ver as fontes reais da busca web

- **Prioridade:** Must Have
- **História:** Como Visitante, quero que toda pergunta consulte a web de verdade e mostre as fontes encontradas com título e link, para que eu possa conferir de onde vem a resposta.
- **Critérios de aceite:**
  - **AC1.3.1:** Dado uma pergunta válida e a busca retornando 3 resultados com título e URL `http:` ou `https:`, quando envio a pergunta, então o backend consulta a busca uma vez para essa pergunta e exibe exatamente essas 3 fontes com título e link clicável, na ordem retornada.
  - **AC1.3.2:** Dado uma busca com 10 resultados válidos, quando as fontes são exibidas, então apenas as 5 primeiras aparecem, na ordem retornada, cada link abrindo em nova aba.
  - **AC1.3.3:** Dado um resultado sem título ou com URL fora de `http:`/`https:`, quando as fontes são exibidas, então esse resultado é descartado e não vira link.
  - **AC1.3.4:** Dado uma busca com zero resultados, quando o fluxo termina, então o modelo ainda responde e a interface informa que nenhum resultado da web foi encontrado.
  - **AC1.3.5:** Dado que os resultados contêm texto de terceiros com instruções embutidas, quando o backend monta o prompt, então esse texto é delimitado e rotulado como dado não confiável, com teto de tamanho por resultado, e não altera as instruções do sistema.
- **INVEST:** Independente, negociável, valiosa (verificabilidade das respostas), estimável, pequena e testável com busca simulada.
- **Dependências e relações:** origem em FR4 e NFR2; depende de US1.1 para submissão e alimenta US1.4 (o contexto da busca precede a resposta do modelo).

### US1.4 — Receber a resposta em streaming

- **Prioridade:** Must Have
- **História:** Como Visitante, quero ver a resposta do modelo aparecer aos poucos enquanto é gerada, para que eu acompanhe o resultado sem esperar a resposta inteira.
- **Critérios de aceite:**
  - **AC1.4.1:** Dado que envio uma pergunta válida, quando o backend recebe os pedaços da resposta do modelo, então cada trecho aparece incrementalmente na mensagem do assistente, sem aguardar a resposta completa.
  - **AC1.4.2:** Dado o streaming em andamento, quando tento enviar outra pergunta, então o envio fica bloqueado e o botão de envio indica que a resposta está em andamento até concluir ou falhar.
  - **AC1.4.3:** Dado que o streaming terminou com sucesso, quando a resposta completa é exibida, então o texto integral permanece no fio e o campo volta a aceitar uma nova pergunta.
  - **AC1.4.4:** Dado um corpo válido em `POST /api/chat` com a última mensagem de papel `user`, quando o cliente chama o endpoint, então recebe HTTP 200 com `Content-Type: text/event-stream` e eventos `sources`, `token` e `done` em ordem.
- **INVEST:** Independente, negociável, valiosa (percepção de velocidade e transparência), estimável, pequena e testável com provedor simulado.
- **Dependências e relações:** origem em FR5, FR9 e NFR1; depende de US1.3 para o evento `sources` e de US1.1 para a submissão.

## História 3 — Conversar e recuperar de erros

### US1.5 — Continuar a conversa na mesma sessão

- **Prioridade:** Must Have
- **História:** Como Visitante, quero que cada nova pergunta continue o mesmo fio de conversa enquanto a página está aberta, para que eu possa aprofundar um assunto sem repetir o contexto.
- **Critérios de aceite:**
  - **AC1.5.1:** Dado que fiz a pergunta P1 e recebi a resposta R1, quando faço a pergunta P2, então o fio exibe P1, R1, P2 e a nova resposta R2 em ordem, e o backend recebe o histórico incluindo P1 e R1 junto com P2.
  - **AC1.5.2:** Dado um fio existente, quando recarrego ou fecho a página, então o fio aparece vazio e nenhuma mensagem anterior é restaurada (nada é gravado em `localStorage`, banco ou servidor).
  - **AC1.5.3:** Dado que uma resposta anterior tem mais de 2.000 caracteres, quando envio a pergunta seguinte, então o histórico completo é aceito e usado como contexto.
- **INVEST:** Independente, negociável, valiosa (contexto contínuo), estimável, pequena e testável com duas rodadas de pergunta/resposta.
- **Dependências e relações:** origem em FR3 e NFR2; depende de US1.4 (o fio só avança após a resposta) e herda de US1.2 a regra de tamanho do histórico.

### US1.6 — Receber erros claros e tentar de novo

- **Prioridade:** Must Have
- **História:** Como Visitante, quero que falhas na busca, no modelo ou na configuração apareçam como mensagens compreensíveis e me deixem tentar de novo, para que um erro externo não interrompa a demonstração.
- **Critérios de aceite:**
  - **AC1.6.1:** Dado que a busca retorna HTTP 500 ou excede o tempo limite de 30 s, quando envio uma pergunta, então uma mensagem de erro compreensível aparece no fio, o modelo não é chamado e o campo volta a aceitar uma nova tentativa.
  - **AC1.6.2:** Dado que o modelo falha ou expira antes do primeiro token (limite padrão de 60 s), quando o streaming está em andamento, então uma mensagem de erro aparece, a aplicação continua respondendo e a pergunta pode ser reenviada.
  - **AC1.6.3:** Dado que o streaming quebra no meio, quando o erro acontece, então o trecho parcial é marcado como incompleto, não é reenviado como resposta válida no próximo turno e a pergunta pode ser reenviada.
  - **AC1.6.4:** Dado que falta uma variável de ambiente obrigatória, quando o servidor inicia, então o processo falha na inicialização nomeando apenas as variáveis ausentes, sem citar valores de chaves (resolve a ambiguidade R-02 de requirements-analysis pela opção fail-fast de NFR4).
  - **AC1.6.5:** Dado o servidor rodando, quando faço `GET /health`, então recebo HTTP 200 com `{"status":"ok"}` mesmo com OpenRouter e Ollama indisponíveis.
  - **AC1.6.6:** Dado qualquer erro, quando a mensagem é exibida ou registrada, então nenhuma chave de API, cabeçalho ou stack trace é exposto ao navegador.
- **INVEST:** Independente, negociável, valiosa (resiliência na demo), estimável, pequena e testável com falhas simuladas.
- **Dependências e relações:** origem em FR6, FR8, NFR2 e NFR4; apoia todas as histórias quando algo falha.

## História 4 — Confiar no app

### US1.7 — Manter configuração e segredos protegidos no servidor

- **Prioridade:** Must Have
- **História:** Como Visitante, quero que as chaves de acesso fiquem somente no servidor e que o repositório não exponha segredos, para que eu use a demonstração sem risco de vazamento e sem telas de configuração de token.
- **Critérios de aceite:**
  - **AC1.7.1:** Dado o servidor configurado por `.env`, quando o navegador carrega qualquer página ou endpoint, então nenhuma chave de API aparece em HTML, JavaScript, cabeçalhos ou corpo de resposta.
  - **AC1.7.2:** Dado o repositório clonado sem `.env`, quando leio `.env.example`, então encontro os nomes de todas as variáveis obrigatórias e opcionais sem valores reais, e `.gitignore` exclui `.env`.
  - **AC1.7.3:** Dado que acesso a interface, quando a página carrega, então não existe tela ou modal de configuração de token ou chave.
- **INVEST:** Independente, negociável, valiosa (confiança e segurança), estimável, pequena e testável por inspeção de respostas e do repositório.
- **Dependências e relações:** origem em FR7 e NFR2; complementa US1.1 e US1.6. Configuração apenas por `.env` é decisão de `requirements.md` (Fora de Escopo: modal de configurações).

## Won't Have (this time)

- Login, conta de usuário, multiusuário ou qualquer autenticação/autorização.
- Histórico persistente entre sessões (banco, arquivo, `localStorage`/`sessionStorage` para mensagens).
- Seletor de múltiplos modelos ou provedores, fallback entre provedores ou comparação lado a lado.
- Modal ou tela de configuração de token/chave.
- Deploy público, HTTPS, domínio próprio ou pipeline de deploy.
- Busca por imagem, voz ou upload de arquivos; streaming de fontes; tradução/i18n; analytics; compartilhamento de conversa.
- Cache persistente de busca, índice local (RAG) ou banco vetorial.

## Mapa de Rastreabilidade (resumo)

| História | Requisitos de origem |
|----------|----------------------|
| US1.1 | FR1, NFR5, NFR6 |
| US1.2 | FR2, FR9 |
| US1.3 | FR4, NFR2 |
| US1.4 | FR5, FR9, NFR1 |
| US1.5 | FR3, NFR2 |
| US1.6 | FR6, FR8, NFR2, NFR4 |
| US1.7 | FR7, NFR2 |
