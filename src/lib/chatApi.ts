import type { ChatApiRequest, ChatApiResponse, ChatMessage, ChatResult, ChatResultValue } from '../types/chat';

export const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL as string | undefined)?.trim() || 'http://localhost:8080';
export const CHAT_ENDPOINT = `${BACKEND_URL.replace(/\/$/, '')}/mcpservice/api/chat`;
export const BACKEND_HEALTH_URL =
  (import.meta.env.VITE_BACKEND_HEALTH_URL as string | undefined)?.trim() ||
  `${BACKEND_URL.replace(/\/$/, '')}/mcpservice/swagger-ui/index.html`;
const CONNECTION_TIMEOUT_MS = 3000;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeResultValue(value: unknown): ChatResultValue | undefined {
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    value === null
  ) {
    return value;
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => normalizeResultValue(item))
      .filter((item): item is ChatResultValue => item !== undefined);
  }

  if (isObject(value)) {
    const normalizedEntries = Object.entries(value)
      .map(([key, entryValue]) => {
        const normalizedValue = normalizeResultValue(entryValue);
        return normalizedValue === undefined ? null : [key, normalizedValue] as const;
      })
      .filter((entry): entry is readonly [string, ChatResultValue] => entry !== null);

    return Object.fromEntries(normalizedEntries);
  }

  return undefined;
}

function normalizeResult(value: unknown): ChatResult {
  const normalized = normalizeResultValue(value);
  return normalized && !Array.isArray(normalized) && typeof normalized === 'object' ? normalized : null;
}

export async function probeBackendConnection(): Promise<boolean> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), CONNECTION_TIMEOUT_MS);

  try {
    const response = await fetch(BACKEND_HEALTH_URL, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });

    return response.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function parseChatResponse(payload: unknown): ChatApiResponse {
  if (!isObject(payload)) {
    throw new Error('Backend returned an invalid JSON response.');
  }

  const reply = typeof payload.reply === 'string' ? payload.reply.trim() : '';
  const intent = typeof payload.intent === 'string' ? payload.intent.trim() : null;
  const result = normalizeResult(payload.result);

  if (!reply) {
    throw new Error('Backend returned JSON but no reply was provided.');
  }

  return { reply, intent, result };
}

export async function requestAssistantReply(message: string): Promise<ChatMessage> {
  const response = await fetch(CHAT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ message } satisfies ChatApiRequest),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `Request failed with status ${response.status}`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Backend returned a non-JSON response for the Java chat contract.');
  }

  const payload = parseChatResponse((await response.json()) as unknown);

  return {
    role: 'assistant',
    content: payload.reply ?? '',
    intent: payload.intent ?? null,
    result: payload.result ?? null,
  };
}
