import { FormEvent, KeyboardEvent, useEffect, useState } from 'react';
import { BACKEND_URL, CHAT_ENDPOINT, probeBackendConnection, requestAssistantReply } from './lib/chatApi';
import type { ChatMessage } from './types/chat';

const STARTER_PROMPTS = [
  'List all departments',
  'Who is employee 3?',
  'Summarize current company structure',
];

const INITIAL_ASSISTANT_MESSAGE: ChatMessage = {
  role: 'assistant',
  content:
    'Ask about departments, employees, or other company data. The UI sends a single message per request and shows any structured tool result returned by the backend.',
};

const RECONNECT_INTERVAL_MS = 5000;

type BackendStatus = 'checking' | 'connected' | 'disconnected';

function formatResult(result: ChatMessage['result']): string {
  if (!result) {
    return '';
  }

  return JSON.stringify(result, null, 2);
}

function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_ASSISTANT_MESSAGE]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('checking');

  useEffect(() => {
    let isMounted = true;

    async function checkConnection() {
      const isConnected = await probeBackendConnection();
      if (!isMounted) {
        return;
      }

      setBackendStatus(isConnected ? 'connected' : 'disconnected');
    }

    void checkConnection();
    const intervalId = window.setInterval(() => {
      void checkConnection();
    }, RECONNECT_INTERVAL_MS);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  async function sendMessage(content: string) {
    const trimmed = content.trim();
    if (!trimmed || isSending) {
      return;
    }

    const nextUserMessage: ChatMessage = { role: 'user', content: trimmed };

    setMessages((current) => [...current, nextUserMessage]);
    setDraft('');
    setError(null);
    setIsSending(true);

    try {
      const assistantReply = await requestAssistantReply(trimmed);
      setMessages((current) => [...current, assistantReply]);
      setBackendStatus('connected');
    } catch (sendError) {
      const message = sendError instanceof Error ? sendError.message : 'Unknown request error.';
      setError(message);
      setBackendStatus('disconnected');
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  function handleTextareaKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(draft);
    }
  }

  function handleReset() {
    setMessages([INITIAL_ASSISTANT_MESSAGE]);
    setDraft('');
    setError(null);
    setIsSending(false);
  }

  const statusTone =
    backendStatus === 'connected'
      ? 'status-connected'
      : backendStatus === 'disconnected'
        ? 'status-disconnected'
        : 'status-checking';

  const statusLabel =
    backendStatus === 'connected'
      ? 'Backend connected'
      : backendStatus === 'disconnected'
        ? 'Backend unavailable. Retrying every 5 seconds.'
        : 'Checking backend connection...';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <p className="eyebrow">MCP UI</p>
          <h1>Company Data Chat</h1>
          <p className="sidebar-copy">
            Frontend-only chat client for the backend service at <code>{CHAT_ENDPOINT}</code>.
          </p>
        </div>

        <div className={`status-panel ${statusTone}`}>
          <p className="section-label">Backend status</p>
          <p className="status-text">{statusLabel}</p>
        </div>

        <div className="starter-panel">
          <p className="section-label">Starter prompts</p>
          <div className="starter-list">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                className="starter-card"
                type="button"
                onClick={() => void sendMessage(prompt)}
                disabled={isSending || backendStatus === 'disconnected'}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <button className="secondary-button" type="button" onClick={handleReset}>
          New chat
        </button>
      </aside>

      <main className="chat-panel">
        <header className="chat-header">
          <div>
            <p className="eyebrow">Single-page React client</p>
            <h2>Ask about company records</h2>
          </div>
          <p className="header-note">Env base URL: <code>{BACKEND_URL}</code></p>
        </header>

        <div className="transcript">
          {backendStatus === 'disconnected' ? (
            <div className="connection-banner" role="status">
              The backend at <code>{BACKEND_URL}</code> is not responding. The UI will keep retrying automatically.
            </div>
          ) : null}

          {messages.map((message, index) => {
            const resultText = formatResult(message.result);

            return (
              <article
                key={`${message.role}-${index}`}
                className={`message-row ${message.role === 'user' ? 'user-row' : 'assistant-row'}`}
              >
                <div className="avatar">{message.role === 'user' ? 'U' : 'AI'}</div>
                <div className="message-bubble">
                  <p className="message-role">{message.role === 'user' ? 'You' : 'Assistant'}</p>
                  <p className="message-content">{message.content}</p>
                  {message.intent ? <p className="intent-chip">Intent: {message.intent}</p> : null}
                  {resultText ? (
                    <div className="result-panel">
                      <p className="result-label">Tool result</p>
                      <pre className="result-content">{resultText}</pre>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}

          {isSending ? (
            <article className="message-row assistant-row">
              <div className="avatar">AI</div>
              <div className="message-bubble loading-bubble">
                <p className="message-role">Assistant</p>
                <div className="typing-indicator" aria-label="Assistant is typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </article>
          ) : null}
        </div>

        <div className="composer-wrap">
          {error ? <p className="error-banner">{error}</p> : null}

          <form className="composer" onSubmit={handleSubmit}>
            <textarea
              className="composer-input"
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder={backendStatus === 'disconnected' ? 'Waiting for backend connection...' : 'Ask a question about company data...'}
              disabled={isSending || backendStatus === 'disconnected'}
            />
            <button
              className="send-button"
              type="submit"
              disabled={isSending || backendStatus === 'disconnected' || !draft.trim()}
            >
              Send
            </button>
          </form>
          <p className="composer-hint">Press Enter to send, Shift+Enter for a new line.</p>
        </div>
      </main>
    </div>
  );
}

export default App;
