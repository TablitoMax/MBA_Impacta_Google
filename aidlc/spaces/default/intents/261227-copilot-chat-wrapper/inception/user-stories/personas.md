# Personas — BuscaChat

Documento derivado de `requirements.md` e das respostas das perguntas de User Stories (Q1).

## Persona principal: Visitante

- **Nome:** Visitante
- **Papel:** pessoa que abre o BuscaChat no navegador e faz perguntas durante a demonstração local; não tem conta, não faz login e não compartilha a sessão.
- **Objetivos:**
  - Encontrar uma resposta útil para uma pergunta, apoiada em resultados reais da web.
  - Conferir as fontes usadas na resposta, com título e link clicável.
  - Continuar perguntando sobre o mesmo assunto sem recomeçar do zero.
  - Entender rapidamente o que aconteceu quando algo falha e conseguir tentar de novo.
- **Dores:**
  - Respostas de chatbots que não mostram de onde veio a informação.
  - Perder o fio da conversa ou ter que reescrever o contexto a cada pergunta.
  - Interfaces confusas, lentas ou com mensagens de erro técnicas.
  - Exposição de chaves ou configurações no navegador.
- **Contexto de uso:** navegador atual em `http://localhost:<porta>/`, em português do Brasil, durante uma sessão única de demonstração; a página inicial é limpa, com caixa de busca central e marca própria "BuscaChat".
- **Conforto técnico:** médio — usa buscadores e chats com familiaridade, sem precisar de conhecimento de programação.
- **Frequência:** esporádica, concentrada na demonstração de hoje (poucos minutos, uma sessão).
- **Prioridade:** única persona do POC (primária).

## Relação entre personas

- **Visitante** é a única persona; todas as histórias `US1.1`–`US1.7` pertencem a ela.
- **Sem personas secundárias:** o professor/avaliador assiste à demonstração, mas não usa o sistema em um papel próprio; não há administrador, conta de usuário nem multiusuário (fora de escopo em `requirements.md`).
- Personas descartadas explicitamente: Administrador/operador, Usuário com conta e Avaliador como persona de sistema.
