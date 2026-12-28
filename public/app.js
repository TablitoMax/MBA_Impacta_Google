/**
 * Front-end do BuscaChat.
 * - Mantém o histórico exclusivamente em memória (recarregar descarta tudo).
 * - Valida a pergunta antes de chamar `POST /api/chat`.
 * - Consome o stream SSE incrementalmente (`sources`, `token`, `done`, `error`).
 * - Insere todo texto dinâmico apenas com `textContent` / `createElement`.
 */

const MAX_QUESTION_LENGTH = 2000;
const MAX_SOURCES = 5;

const pageEl = document.getElementById('page');
const formEl = document.getElementById('search-form');
const inputEl = document.getElementById('question');
const buttonEl = document.getElementById('send-button');
const errorEl = document.getElementById('validation-error');
const conversationEl = document.getElementById('conversation');

/** @type {Array<{ role: 'user' | 'assistant', content: string }>} */
const history = [];
let isStreaming = false;

function showValidationError(message) {
  errorEl.textContent = message;
  errorEl.hidden = false;
}

function clearValidationError() {
  errorEl.textContent = '';
  errorEl.hidden = true;
}

function setStreamingState(active, label = 'Pesquisando...') {
  isStreaming = active;
  formEl.classList.toggle('is-streaming', active);
  buttonEl.disabled = active;
  inputEl.disabled = active;
  buttonEl.setAttribute('aria-busy', active ? 'true' : 'false');
  buttonEl.textContent = active ? label : 'Pesquisar';
}

function isSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.trim() === '') {
    return false;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function appendUserMessage(content) {
  const article = document.createElement('article');
  article.className = 'message message-user';

  const role = document.createElement('p');
  role.className = 'message-role';
  role.textContent = 'Você';

  const body = document.createElement('p');
  body.className = 'message-body';
  body.textContent = content;

  article.appendChild(role);
  article.appendChild(body);
  conversationEl.appendChild(article);
  return article;
}

function createAssistantMessage() {
  const article = document.createElement('article');
  article.className = 'message message-assistant';

  const role = document.createElement('p');
  role.className = 'message-role';
  role.textContent = 'BuscaChat';

  const body = document.createElement('p');
  body.className = 'message-body';
  body.textContent = '';

  const status = document.createElement('p');
  status.className = 'message-status';
  status.textContent = 'Consultando fontes na web...';

  const sourcesContainer = document.createElement('div');
  sourcesContainer.className = 'sources';
  sourcesContainer.hidden = true;

  const errorBox = document.createElement('p');
  errorBox.className = 'message-error';
  errorBox.setAttribute('role', 'alert');
  errorBox.hidden = true;

  article.appendChild(role);
  article.appendChild(body);
  article.appendChild(status);
  article.appendChild(sourcesContainer);
  article.appendChild(errorBox);
  conversationEl.appendChild(article);

  return { article, body, status, sourcesContainer, errorBox };
}

function renderSources(container, data) {
  container.textContent = '';
  container.hidden = false;

  const heading = document.createElement('p');
  heading.className = 'sources-title';
  heading.textContent = 'Fontes';
  container.appendChild(heading);

  const items = Array.isArray(data?.sources) ? data.sources.slice(0, MAX_SOURCES) : [];
  const validItems = items.filter(
    (item) =>
      item &&
      typeof item.title === 'string' &&
      item.title.trim() !== '' &&
      isSafeHttpUrl(item.url),
  );

  if (validItems.length === 0 || data?.noResults) {
    const empty = document.createElement('p');
    empty.className = 'sources-empty';
    empty.textContent = 'Nenhum resultado da web foi encontrado.';
    container.appendChild(empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'sources-list';
  for (const item of validItems) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'source-link';
    link.href = item.url.trim();
    link.textContent = item.title.trim();
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    li.appendChild(link);
    list.appendChild(li);
  }
  container.appendChild(list);
}

function parseSseFrame(frame) {
  let eventName = 'message';
  const dataLines = [];

  for (const rawLine of frame.split(/\r?\n/)) {
    if (rawLine === '' || rawLine.startsWith(':')) {
      continue;
    }
    if (rawLine.startsWith('event:')) {
      eventName = rawLine.slice(6).trim();
    } else if (rawLine.startsWith('data:')) {
      dataLines.push(rawLine.slice(5).trim());
    }
  }

  if (dataLines.length === 0) {
    return null;
  }

  try {
    return { event: eventName, data: JSON.parse(dataLines.join('\n')) };
  } catch {
    return null;
  }
}

async function readSseStream(response, handlers) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? '';

      for (const frame of frames) {
        const parsed = parseSseFrame(frame);
        if (parsed) {
          handlers(parsed.event, parsed.data);
        }
      }
    }

    buffer += decoder.decode();
    if (buffer.trim() !== '') {
      const parsed = parseSseFrame(buffer);
      if (parsed) {
        handlers(parsed.event, parsed.data);
      }
    }
  } finally {
    reader.releaseLock();
  }
}

async function submitQuestion(rawQuestion) {
  const question = rawQuestion.trim();
  if (question === '') {
    showValidationError('Digite uma pergunta antes de pesquisar.');
    return;
  }
  if (rawQuestion.length > MAX_QUESTION_LENGTH) {
    showValidationError(
      `A pergunta deve ter no máximo ${MAX_QUESTION_LENGTH} caracteres.`,
    );
    return;
  }

  clearValidationError();
  pageEl.classList.add('has-messages');
  appendUserMessage(rawQuestion);
  const assistant = createAssistantMessage();
  inputEl.value = '';
  setStreamingState(true, 'Pesquisando...');

  const requestMessages = [...history, { role: 'user', content: rawQuestion }];
  let fullAnswer = '';
  let receivedDone = false;
  let receivedError = false;

  const markIncomplete = (errorMessage) => {
    if (fullAnswer.length > 0) {
      assistant.status.textContent = 'Resposta incompleta';
      assistant.status.classList.add('incomplete');
      assistant.status.hidden = false;
    } else {
      assistant.status.hidden = true;
    }
    assistant.errorBox.textContent = errorMessage;
    assistant.errorBox.hidden = false;
  };

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: requestMessages }),
    });

    if (!response.ok) {
      let message = 'Não foi possível processar a pergunta. Tente novamente.';
      try {
        const errorJson = await response.json();
        if (errorJson?.error?.message) {
          message = String(errorJson.error.message);
        }
      } catch {
        // mantém mensagem segura padrão
      }
      receivedError = true;
      markIncomplete(message);
      return;
    }

    if (!response.body) {
      receivedError = true;
      markIncomplete('O servidor não retornou fluxo de resposta.');
      return;
    }

    await readSseStream(response, (eventName, data) => {
      if (eventName === 'sources') {
        renderSources(assistant.sourcesContainer, data);
        assistant.status.textContent = 'Gerando resposta...';
        setStreamingState(true, 'Respondendo...');
      } else if (eventName === 'token') {
        const text = typeof data?.text === 'string' ? data.text : '';
        if (text !== '') {
          fullAnswer += text;
          assistant.body.textContent = fullAnswer;
          assistant.status.hidden = true;
        }
      } else if (eventName === 'done') {
        receivedDone = true;
        assistant.status.hidden = true;
      } else if (eventName === 'error') {
        receivedError = true;
        const message =
          typeof data?.message === 'string' && data.message.trim() !== ''
            ? data.message
            : 'Ocorreu um erro ao gerar a resposta.';
        markIncomplete(message);
      }
    });

    if (receivedDone && !receivedError) {
      history.push({ role: 'user', content: rawQuestion });
      history.push({ role: 'assistant', content: fullAnswer });
    } else if (!receivedError) {
      markIncomplete(
        'A conexão foi encerrada antes do término da resposta. Tente novamente.',
      );
    }
  } catch {
    markIncomplete('Não foi possível conectar ao servidor. Tente novamente.');
  } finally {
    setStreamingState(false);
    inputEl.focus();
  }
}

formEl.addEventListener('submit', (event) => {
  event.preventDefault();
  if (isStreaming) {
    return;
  }
  void submitQuestion(inputEl.value);
});
