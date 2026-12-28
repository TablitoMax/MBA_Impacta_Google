# BuscaChat

Aplicação web minimalista em português do Brasil com visual limpo inspirado em buscador, que combina **busca na web** (DuckDuckGo Instant Answer API) com **respostas em streaming via LLM** (OpenRouter).

Projeto desenvolvido para trabalho acadêmico de MBA em Engenharia de Software, priorizando **monolito modular com bounded contexts flat**, **KISS**, **YAGNI**, zero dependências de runtime e segurança básica por padrão.

## Funcionalidades

- Página inicial limpa com marca própria (**BuscaChat**), acessível e responsiva (a partir de `360px`).
- Conversa multi-turno na mesma sessão (histórico **exclusivamente em memória**; recarregar a página limpa tudo).
- Busca web executada **sempre antes** de chamar o LLM, exibindo até **5 fontes** com link `http:`/`https:` abrindo em nova aba.
- Respostas do modelo transmitidas em **streaming (SSE)** token a token via `POST /api/chat`.
- Validação de entrada no cliente e no servidor (pergunta obrigatória, máx. `2.000` caracteres; histórico de respostas do assistente sem esse limite).
- Tratamento seguro de erros e timeouts (sem vazar chaves, cabeçalhos, corpos de erro ou stack traces).
- Proteção contra prompt injection (bloco `<fontes_web>` delimitado e rotulado como dado não confiável, truncado em `1.000` caracteres por fonte).
- Proteção contra XSS (renderização exclusivamente com `textContent` / `createElement`, CSP e headers de segurança).
- Endpoint de saúde `GET /health` sem chamadas externas.
- Pipeline de CI no GitHub Actions validando `lint`, `typecheck` e `test` em Node `20.x` e `24.x`.

## Arquitetura

Monolito modular em TypeScript (ES modules) com bounded contexts flat:

```text
src/
├── config/
│   ├── dotenv.ts        # Leitura opcional de .env sem sobrescrever process.env
│   └── config.ts        # Validação fail-fast das variáveis de ambiente
├── search/
│   ├── sources.ts       # Normalização e filtragem de fontes (http/https, máx. 5)
│   └── web-search.ts    # Cliente DuckDuckGo Instant Answer API (sem API key)
├── llm/
│   └── openrouter.ts    # Cliente OpenRouter em streaming SSE com timeout até 1º token
├── chat/
│   ├── validation.ts    # Validação do payload de POST /api/chat
│   ├── prompt.ts        # System prompt e bloco delimitado <fontes_web>
│   └── chat-service.ts  # Orquestração sources -> token... -> done | error
├── http/
│   ├── logger.ts        # Log seguro (método, rota sem query, status, duração)
│   ├── static.ts        # Servir /, /styles.css e /app.js com headers/CSP
│   └── app.ts           # Rotas HTTP, SSE, limite de corpo (1 MB) e erros centrais
└── server.ts            # Composition root e shutdown gracioso (SIGINT/SIGTERM)

public/
├── index.html           # Estrutura HTML semântica e acessível (pt-BR)
├── styles.css           # Estilo limpo, responsivo e contraste >= 4,5:1
└── app.js               # Estado em memória e consumo incremental de SSE

tests/
├── unit/                # 7 arquivos de testes unitários
└── integration/         # Testes do servidor HTTP/SSE e checagens estáticas da UI
```

## Pré-requisitos

- **Node.js `20.6+`** (testado com Node `20.x` e `24.x`).
- Conta na [OpenRouter](https://openrouter.ai/) com uma chave de API (`OPENROUTER_API_KEY`).

> A busca na web usa a **DuckDuckGo Instant Answer API** (`https://api.duckduckgo.com/?format=json`), que não exige chave de API. Ela retorna melhores resultados para entidades e conceitos diretos (ex.: `"Node.js"`, `"Brazil"`, `"JavaScript"`). Quando nenhum resultado é encontrado, o app informa isso claramente e o modelo responde com conhecimento geral.

## Configuração

1. Instale as dependências de desenvolvimento:

```bash
npm install
```

2. Copie o arquivo de exemplo de ambiente:

```bash
cp .env.example .env
```

No PowerShell:

```powershell
Copy-Item .env.example .env
```

3. Preencha o `.env` com suas credenciais locais (nunca commite esse arquivo — ele já está no `.gitignore`):

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `OPENROUTER_API_KEY` | Sim | — | Chave da API da OpenRouter |
| `OPENROUTER_MODEL` | Sim | `openrouter/free` | Modelo utilizado na OpenRouter (router gratuito por padrão) |
| `PORT` | Não | `3000` | Porta HTTP local (`1`–`65535`) |
| `SEARCH_TIMEOUT_MS` | Não | `30000` | Tempo limite da busca web (ms) |
| `LLM_TIMEOUT_MS` | Não | `60000` | Tempo limite até o primeiro token do LLM (ms) |

## Como executar

```bash
npm start
```

Depois abra `http://localhost:3000` no navegador.

## Qualidade e testes

```bash
npm run lint        # ESLint (flat config)
npm run typecheck   # TypeScript (tsc --noEmit)
npm test            # Node test runner + tsx (42 testes, sem rede real)
```

Todos os testes de unidade e integração usam provedores simulados (`fetchImpl` injetável) e não dependem de internet nem de chaves reais.

## Endpoints

- `GET /` — página inicial do BuscaChat (`/styles.css` e `/app.js` locais).
- `GET /health` — retorna `200 {"status":"ok"}` sem chamar serviços externos.
- `POST /api/chat` — recebe `{"messages":[{"role":"user"|"assistant","content":"..."}]}`:
  - Payload inválido → `400 {"error":{"code":"invalid_request","message":"..."}}`
  - Corpo acima de 1 MB → `413 {"error":{"code":"payload_too_large","message":"..."}}`
  - Válido → `200 text/event-stream` com eventos SSE:
    - `sources`: `{"sources":[{"title":"...","url":"..."}],"noResults":boolean}`
    - `token`: `{"text":"..."}`
    - `done`: `{}`
    - `error`: `{"message":"..."}`

## Fora de escopo (intencionalmente)

- Login, contas de usuário ou autenticação.
- Persistência de histórico (banco, arquivos ou `localStorage`).
- Seletor de modelos/provedores ou tela de configuração de token.
- Deploy público, cache/RAG ou banco vetorial.

## Registro do processo (AI-DLC)

Os artefatos de especificação, requisitos, histórias de usuário, plano de geração de código e resumo estão versionados em [`aidlc/`](./aidlc/).
