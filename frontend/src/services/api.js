/*
 * Single API transport layer.
 * Derived 1:1 from the calls that exist in the legacy frontend
 * (frontend/assets/js/{auth,checkexistingauth,turnstile,script}.js).
 * Every request sends credentials: 'include' so the httponly auth_token cookie travels.
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const FRONTEND_BASE = (import.meta.env.VITE_FRONTEND_BASE_URL || '').replace(/\/+$/, '');

export const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || '';

export function apiUrl(path = '') {
  return `${API_BASE}/${String(path).replace(/^\/+/, '')}`;
}

export function frontendUrl(path = '') {
  return `${FRONTEND_BASE}/${String(path).replace(/^\/+/, '')}`;
}

export class ApiError extends Error {
  constructor(message, { status = 0, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const init = { method, credentials: 'include' };

  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }

  const response = await fetch(apiUrl(path), init);

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const detail = data && data.detail ? data.detail : `Request failed (${response.status})`;
    throw new ApiError(detail, { status: response.status, data });
  }

  return data;
}

export const authApi = {
  validate: () => request('/auth/validate'),
  logout: (email) => request('/auth/logout', { method: 'POST', body: { email } }),
  loginUrl: (captchaToken) => {
    const url = new URL(apiUrl('/login'));
    url.searchParams.set('captchaToken', captchaToken);
    return url.toString();
  },
};

export const keysApi = {
  validateN8n: (n8nUrl, n8nApiKey) =>
    request('/validate-n8n-api-key', { method: 'POST', body: { n8nUrl, n8nApiKey } }),
  validateGemini: (geminiApiKey) =>
    request('/validate-gemini-api-key', { method: 'POST', body: { geminiApiKey } }),
};

export const chatApi = {
  recent: () => request('/chat/recent'),
  create: () => request('/chat/new', { method: 'POST' }),
  list: () => request('/chat/list'),
  messages: (chatId) => request(`/chat/${chatId}/messages`),
  rename: (chatId, title) => request(`/chat/${chatId}/title`, { method: 'PUT', body: { title } }),
  remove: (chatId) => request(`/chat/${chatId}`, { method: 'DELETE' }),
};

export async function* streamAgentMessage(
  { message, chatId, n8nApiKey, geminiApiKey, n8nUri },
  { signal } = {}
) {
  const response = await fetch(apiUrl('/agent/stream'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      message,
      chat_id: chatId,
      n8n_api_key: n8nApiKey,
      gemini_api_key: geminiApiKey,
      n8n_uri: n8nUri,
    }),
    signal,
  });

  if (!response.ok || !response.body) {
    throw new ApiError(`Stream request failed (${response.status})`, { status: response.status });
  }

  yield* readSseEvents(response.body);
}

// Yields parsed `data:` payloads. Buffers partial lines across reads so a
// chunk boundary can never split an SSE event (legacy code dropped those).
async function* readSseEvents(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const emit = function* (line) {
    if (!line.startsWith('data: ')) return;
    try {
      yield JSON.parse(line.slice(6));
    } catch {
      // ignore malformed frames, same as legacy behavior
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();

    for (const line of lines) {
      yield* emit(line);
    }
  }

  buffer += decoder.decode();
  for (const line of buffer.split('\n')) {
    yield* emit(line);
  }
}
