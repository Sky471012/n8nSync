import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Menu } from 'lucide-react';
import ChatSidebar from '../components/layout/ChatSidebar';
import MessageContent from '../components/MessageContent';
import { ApiKeyModal, ErrorModal, RenameModal } from '../components/ChatModals';
import Button from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { useChat } from '../hooks/useChat';
import { cn } from '../lib/cn';

const MAX_TEXTAREA_HEIGHT = 160;

function formatTime(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatDashboard() {
  const { user } = useAuth();
  const {
    messages,
    isLoading,
    isSending,
    sendMessage,
    apiKeyOverlayOpen,
    actionError,
    clearActionError,
  } = useChat();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState(null);
  const [input, setInput] = useState('');
  const [composing, setComposing] = useState(false);
  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  const userName = (user && user.name) || localStorage.getItem('userName') || '';

  // keep the newest message in view
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const autoGrow = (value) => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isSending) return;
    setInput('');
    await sendMessage(text);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (event) => {
    if (event.key !== 'Enter' || event.shiftKey || composing) return;
    event.preventDefault();
    handleSend();
  };

  return (
    <div data-page="chat-dashboard" className="flex h-dvh overflow-hidden bg-canvas text-ink">
      <ChatSidebar
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onRenameRequest={(chat) => setRenameTarget(chat)}
      />

      {drawerOpen && (
        <div
          className="fixed inset-0 z-30 bg-canvas lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-hairline px-3 lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open sidebar"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2">
            <img src="/favicon.png" alt="" className="h-5 w-5" />
            <span className="text-sm font-semibold tracking-tight">n8nSync</span>
          </div>
        </header>

        {/* Messages */}
        <main ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl px-4 py-6">
            {isLoading && <p className="py-4 text-sm text-muted">Loading…</p>}

            {!isLoading && messages.length === 0 && (
              <div className="py-16 text-center">
                <h1 className="text-2xl font-semibold tracking-tight">
                  {userName ? `Welcome ${userName}.` : 'Welcome.'}
                </h1>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
                  Start a conversation to create and manage your n8n workflows through natural
                  language.
                </p>
              </div>
            )}

            {!isLoading &&
              messages.map((message) => {
                const time = formatTime(message.timestamp);
                return (
                  <div
                    key={message.id}
                    className={cn(
                      'mb-4 flex',
                      message.role === 'user' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    <div className={cn('min-w-0', message.role === 'user' ? 'max-w-[85%]' : 'w-full')}>
                      {message.role === 'user' ? (
                        <div className="whitespace-pre-wrap rounded-[16px_16px_4px_16px] bg-cta px-4 py-3 text-sm font-medium leading-relaxed text-cta-fg">
                          {message.content}
                        </div>
                      ) : (
                        <div className="rounded-[16px_16px_16px_4px] bg-ai px-4 py-3">
                          <MessageContent message={message} />
                        </div>
                      )}
                      {time && (
                        <div
                          className={cn(
                            'mt-1 text-xs text-muted',
                            message.role === 'user' ? 'text-right' : 'text-left'
                          )}
                        >
                          {time}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </main>

        {/* Composer */}
        <div className="shrink-0 border-t border-hairline">
          <form
            className="mx-auto flex w-full max-w-3xl items-end gap-2 px-4 py-4"
            onSubmit={(event) => {
              event.preventDefault();
              handleSend();
            }}
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                autoGrow(event.target.value);
              }}
              onKeyDown={handleKeyDown}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
              placeholder="Type your message..."
              aria-label="Message"
              className="max-h-40 min-h-10 flex-1 resize-none rounded-lg border border-hairline bg-canvas px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-tint-ring"
            />
            <Button
              type="submit"
              size="icon"
              className="h-10 w-10 shrink-0"
              disabled={!input.trim()}
              loading={isSending}
              aria-label="Send message"
            >
              {!isSending && <ArrowUp className="h-4 w-4" />}
            </Button>
          </form>
        </div>
      </div>

      <ApiKeyModal open={apiKeyOverlayOpen} />
      <RenameModal open={Boolean(renameTarget)} chat={renameTarget} onClose={() => setRenameTarget(null)} />
      <ErrorModal open={Boolean(actionError)} message={actionError || ''} onClose={clearActionError} />
    </div>
  );
}
