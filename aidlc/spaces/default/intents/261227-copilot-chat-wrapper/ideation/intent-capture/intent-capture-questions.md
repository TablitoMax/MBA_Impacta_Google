# Intent Capture & Framing — Perguntas e Respostas

## Sources

- [desc] Initial description: "preciso de desenvolver uma aplicação com as seguintes características: construa\num aplicativo web que se assemelhe ao \"google\",\nporém não será nada além de um wrapper para uma\nintegração com a API do github copilot, no melhor\nestilo chatbot inteligente …\n\nVamos fazer uma análise e planejamento profundos. Me faça perguntas para clarificação caso tenha dúvidas. Me faça também questionamentos para podermos chegar na melhor solução para o desafio proposto. Este desafio é um trabalho simples do meu MBA em engenharia se software.\n\nSeja sempre crítico e realista. Seja crítico a minhas ideias e suas também.\n\nQuero fazer em monolito modular com bounded context flat, TDD e SDD tático, sem nenhum tipo de super engenharia. Siga os princípios KISS e YAGNI."
- [scope] Workflow-selected scope: `poc`.

## Q1. [Produto] Qual é o problema de verdade?

"Um Google que é um chat com o Copilot" é uma metáfora de interface, não um problema de usuário. Para um trabalho de MBA isso é aceitável, desde que explícito — mas muda o que significa sucesso. Qual é o objetivo central?

- A. Exercício acadêmico para demonstrar engenharia (TDD, SDD, arquitetura, CI) — utilidade real é secundária.
- B. Ferramenta pessoal de consulta com interface de busca mais limpa.
- C. Resolver uma dor real de um público específico (qual?).
- D. Validar a viabilidade técnica de integrar um LLM via API num produto web.
- E. Ainda não definido.
- X. Other (please specify)

[Answer]: A + B — 2026-12-27T21:27:26Z — **Mode:** chat

## Q2. [Usuário] Para quem é o app e quem vai usá-lo?

O "cliente" do trabalho (professor/banca) não é necessariamente o usuário final do app. Quem é cada um?

- A. Só eu (uso pessoal e demonstração na entrega).
- B. O professor/banca, durante a demonstração.
- C. Colegas/alunos, como ferramenta de consulta.
- D. Usuários externos anônimos (público).
- E. Ainda não definido.
- X. Other

[Answer]: B — 2026-12-27T21:27:26Z — **Mode:** chat

## Q3. [Sucesso] Como saberemos, de forma concreta, que o trabalho deu certo? (pode marcar mais de uma)

- A. Demo ponta a ponta: pergunta na página → resposta do modelo aparecendo no navegador.
- B. Repositório com testes verdes, CI ativo e histórico/artefatos que comprovem TDD e SDD.
- C. Atender integralmente à rubrica da disciplina (nota).
- D. Uso real por um número mínimo de pessoas (defina quantas) ou de perguntas respondidas.
- E. Nada além de "funcionar na apresentação".
- X. Other

[Answer]: A + B + C — 2026-12-27T21:27:26Z — **Mode:** chat

## Q4. [Contexto] Qual é o prazo, a rubrica e as restrições da disciplina?

Isso define o que é "simples" de verdade. Há regras sobre API paga, deploy público, uso de IA ou licença do código?

- A. Disciplina com prazo e rubrica já definidos — vou colar a rubrica e o prazo.
- B. Projeto de conclusão/defesa com banca, sem rubrica rígida.
- C. Prazo curto (semanas) e escopo livre.
- D. Sem prazo nem restrição relevante.
- E. Ainda não definido.
- X. Other

[Answer]: entrega hoje - escopo livre...de acordo com o enunciado, pelo jeito uma simulação de um google, que faz pesquisas e dá respostas, porém utilizando llm como interface. e a aplicação é web. — 2026-12-27T21:27:26Z — **Mode:** chat

## Q5. [Premissa técnica — ponto crítico] "API do GitHub Copilot"

Até onde sei, o GitHub Copilot não expõe uma API pública genérica de chat para um wrapper externo consultar — o que existe são Copilot Extensions, que rodam dentro do próprio Copilot, e GitHub Models/inferência via API. Se a premissa for essa, o projeto muda de figura. Qual caminho você já validou?

- A. Existe uma API oficial do Copilot para o meu caso — indico a documentação e a credencial.
- B. Vou usar GitHub Models ou outra API compatível com OpenAI (Azure OpenAI/OpenAI) com minha chave.
- C. Quero, na verdade, uma extensão/agente dentro do GitHub Copilot, não um app externo.
- D. Ainda não validei; aceito trocar o provedor se o Copilot não tiver API pública para isso.
- E. Ainda não definido.
- X. Other

[Answer]: pode ser qualquer api do openrouter gratuita — 2026-12-27T21:27:26Z — **Mode:** chat

## Q6. [Escopo] O que "se parecer com o Google" significa na prática?

- A. Só a página inicial limpa com uma caixa de busca central; a resposta vem como conversa.
- B. Estética inspirada no Google (nome, cores, logo) + caixa de busca, sem busca real na web.
- C. Página de resultados estilo Google, com o chat como resposta principal.
- D. Busca real na web (links + resumo) integrada ao chat.
- E. Ainda não definido.
- X. Other

Nota: usar marca e logo do Google num trabalho acadêmico é possível, mas é um risco desnecessário; um nome de paródia resolve.

[Answer]: A + D — 2026-12-27T21:27:26Z — **Mode:** chat

## Q7. [Fronteira] O que a primeira versão explicitamente NÃO fará? (pode marcar mais de uma)

- A. Contas de usuário/multiusuário e login de usuários finais.
- B. Histórico persistente de conversas entre sessões.
- C. Busca real na web, indexação ou crawling.
- D. Vários provedores/modelos ou comparação lado a lado.
- E. Nenhuma dessas — o MVP já pode ter login, histórico, busca web e multiusuário.
- X. Other

[Answer]: A + B + D (o software tem que ser o mais simples e funcional) — 2026-12-27T21:27:26Z — **Mode:** chat

## Q8. [Stakeholders] Quem decide o escopo, quem influencia e o que precisa ser entregue?

- A. Eu decido; o professor só avalia no final. Entrega: código + demo.
- B. Eu decido; o professor/orientador influencia e pode exigir ajustes. Entrega: relatório + demo.
- C. É um grupo/equipe: todos decidem e precisam de alinhamento.
- D. Usuários externos influenciam o escopo.
- E. Ainda não identificado.
- X. Other

[Answer]: A — 2026-12-27T21:27:26Z — **Mode:** chat

## Q9. [Prazo e abordagem] Entrega hoje x plano mvp de 19 etapas

Você respondeu que a entrega é hoje e que o escopo é livre, mas escolheu o plano mvp, que tem 19 etapas e 19 aprovações, incluindo design completo. Para um dia de trabalho, isso é muito processo. Como quer seguir?

- A. Manter o plano mvp (19 etapas/aprovações) e acelerar ao máximo; aceito o risco de não fechar tudo hoje.
- B. Trocar para o plano express (mais enxuto: requisitos até deploy, sem design e sem revisores).
- C. Trocar para o plano poc (prova de conceito rápida, sem etapas de design).
- D. Manter o mvp, mas pular etapas específicas que eu vou indicar.
- E. Ainda não definido — decida comigo conforme o tempo andar.
- X. Other (please specify)

[Answer]: C — 2026-12-27T21:32:29Z — **Mode:** chat

## Q10. [Busca na web] De onde vêm os resultados e links da busca real?

Você escolheu que o app deve fazer busca real na web e mostrar links + resposta (Q6 D). Como a entrega é hoje e você quer custo zero, qual fonte de busca o MVP pode usar?

- A. Já tenho uma API de busca com chave (ex.: Brave, Tavily, Serper, Google Programmable Search) — vou indicar qual e fornecer a chave.
- B. Pode usar a busca pública do DuckDuckGo (sem chave, lendo os resultados HTML públicos); aceito que pode falhar.
- C. Pode usar a busca web embutida da OpenRouter (plugin web), mesmo que seja paga ou limitada.
- D. Não precisa de busca real na demo; o modelo pode responder sem links externos.
- E. Ainda não definido.
- X. Other (please specify)

[Answer]: ollama — 2026-12-27T21:32:29Z — **Mode:** chat

## Q11. [Viabilidade] Você já tem uma chave da OpenRouter para a demo de hoje?

Você respondeu que pode ser qualquer API gratuita da OpenRouter. Modelos gratuitos têm limites de uso (por exemplo, algumas dezenas de requisições por dia), então para a demo de hoje preciso saber se a credencial já existe.

- A. Sim, já tenho a chave e consigo chamar um modelo gratuito.
- B. Ainda não tenho, mas consigo criar a conta e gerar a chave hoje.
- C. Não tenho e não vou criar; prefiro um provedor simulado (mock) na demo.
- D. Tenho a chave, mas o acesso é pago/não sei se os modelos gratuitos funcionam.
- E. Ainda não definido.
- X. Other (please specify)

[Answer]: vamos utilizar os modelos gratuitos da openrouter — 2026-12-27T21:32:29Z — **Mode:** chat

## Q12. [Enunciado] O que o enunciado oficial exige?

Você disse "de acordo com o enunciado, pelo jeito uma simulação de um google..." — "pelo jeito" indica que o enunciado pode não estar claro. Para não falhar no critério de atender à rubrica, qual é o texto oficial?

- A. Vou colar o enunciado/rubrica nesta conversa.
- B. Não há documento formal; vale só a descrição que eu já dei.
- C. Há um enunciado, mas ele só pede um app web funcional com LLM (sem outros detalhes).
- D. Não tenho acesso ao enunciado agora.
- E. A avaliação é subjetiva, sem rubrica formal.
- X. Other (please specify)

[Answer]: C — 2026-12-27T21:32:29Z — **Mode:** chat

## Q13. [Busca na web] O que "ollama" significa aqui?

Na pergunta 10 (fonte da busca real na web) você respondeu "ollama". Como você também respondeu (Q11) que vamos usar os modelos gratuitos da OpenRouter para o modelo, preciso entender o papel do Ollama — ele é um runtime de modelos, não uma fonte de resultados de busca.

- A. Quero usar o Ollama (local) para o modelo, no lugar da OpenRouter — tenho Ollama instalado e um modelo baixado.
- B. Quero usar a busca web do Ollama (ollama.com, com chave de API) como fonte dos links.
- C. Quero o modelo pela OpenRouter gratuita e o Ollama só para outra coisa (diga o quê).
- D. Me confundi; para a busca real use a opção 10B (DuckDuckGo público, sem chave).
- E. Ainda não definido.
- X. Other (please specify)

[Answer]: ollama web search — 2026-12-27T21:39:00Z — **Mode:** chat

## Q14. [Viabilidade] A chave da OpenRouter já existe?

Na Q11 você confirmou o provedor (modelos gratuitos da OpenRouter), mas não disse se a chave já está criada. Para a demo de hoje:

- A. Já tenho a chave da OpenRouter pronta para usar.
- B. Ainda não tenho, mas consigo criar a conta e gerar a chave hoje.
- C. Não tenho e não vou criar a chave.
- D. Tenho conta, mas não sei se os modelos gratuitos estão disponíveis para ela.
- E. Ainda não definido.
- X. Other (please specify)

[Answer]: A — 2026-12-27T21:35:42Z — **Mode:** chat

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct

## Assumption Confirmation

- [assumption] Existe (ou será criada antes da demonstração) uma conta gratuita na Ollama com chave de API para a busca web; a resposta à pergunta 13 confirmou a fonte de busca, mas não a credencial.
- [assumption] Os limites gratuitos dos modelos da OpenRouter e da Ollama Web Search são suficientes para a demonstração de hoje; a chave da OpenRouter já existe [Q14], mas o limite diário de requisições não foi verificado.
- [assumption] O nome e a identidade visual do aplicativo ainda não foram definidos, incluindo se haverá referência explícita à marca Google; "parecer com o Google" foi confirmado como página inicial limpa com caixa de busca central [Q6].

- A. Accept assumptions
- B. Convert to follow-up questions

[Answer]: A. Accept assumptions
