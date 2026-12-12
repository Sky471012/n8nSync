import { KeyRound, LogOut, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useChat } from '../../hooks/useChat';
import { cn } from '../../lib/cn';

function HistoryRow({ chat, active, onSelect, onRename, onDelete }) {
  return (
    <div
      className={cn(
        'flex items-center gap-1 rounded-md border-l-[3px] px-1 transition-colors',
        active ? 'border-accent bg-tint' : 'border-transparent hover:bg-card'
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(chat.id)}
        className={cn(
          'min-w-0 flex-1 truncate rounded-md px-2 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
          active ? 'text-accent' : 'text-muted hover:text-ink'
        )}
        title={chat.title}
      >
        {chat.title}
      </button>
      <span
        className={cn(
          'flex shrink-0 gap-0.5',
          'lg:pointer-events-none lg:opacity-0',
          'lg:group-hover:pointer-events-auto lg:group-hover:opacity-100',
          'lg:group-focus-within:pointer-events-auto lg:group-focus-within:opacity-100'
        )}
      >
        <button
          type="button"
          onClick={() => onRename(chat)}
          aria-label={`Rename ${chat.title}`}
          className="rounded-md p-1.5 text-muted transition-colors hover:bg-hairline hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(chat.id)}
          aria-label={`Delete ${chat.title}`}
          className="rounded-md p-1.5 text-muted transition-colors hover:bg-hairline hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </span>
    </div>
  );
}

export default function ChatSidebar({ open, onClose, onRenameRequest }) {
  const {
    chats,
    currentChatId,
    isLoading,
    historyError,
    refreshHistory,
    selectChat,
    createNewChat,
    deleteChat,
    clearCredentials,
    isSending,
  } = useChat();
  const { logout } = useAuth();

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-hairline bg-surface transition-transform duration-200',
        'lg:static lg:z-auto lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full'
      )}
      aria-label="Chat sidebar"
    >
      <div className="flex h-14 items-center justify-between border-b border-hairline px-4">
        <Link to="/" className="flex items-center gap-2" aria-label="n8nSync home">
          <img src="/favicon.png" alt="" className="h-5 w-5" />
          <span className="text-sm font-semibold tracking-tight text-ink">n8nSync</span>
        </Link>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close sidebar" className="lg:hidden">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="px-3 pt-3">
        <Button variant="outline" fullWidth onClick={() => createNewChat()} disabled={isSending}>
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-4 pb-2">
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted">Chat History</h2>
          <button
            type="button"
            onClick={() => refreshHistory()}
            aria-label="Refresh chat history"
            className="rounded-md p-1 text-muted transition-colors hover:bg-card hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          {isLoading && <p className="px-1 py-2 text-sm text-muted">Loading chats…</p>}

          {!isLoading && historyError && (
            <div className="rounded-lg border border-hairline bg-card px-3 py-3 text-center">
              <p className="text-sm text-danger">{historyError}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => refreshHistory()}>
                Retry
              </Button>
            </div>
          )}

          {!isLoading && !historyError && chats.length === 0 && (
            <p className="px-1 py-2 text-sm text-muted">No chat history yet</p>
          )}

          {!isLoading &&
            !historyError &&
            chats.map((chat) => (
              <div key={chat.id} className="group mb-1">
                <HistoryRow
                  chat={chat}
                  active={chat.id === currentChatId}
                  onSelect={(id) => {
                    selectChat(id);
                    onClose();
                  }}
                  onRename={onRenameRequest}
                  onDelete={deleteChat}
                />
              </div>
            ))}
        </div>
      </div>

      <div className="border-t border-hairline p-3">
        <button
          type="button"
          onClick={() => clearCredentials()}
          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted transition-colors hover:bg-card hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <KeyRound className="h-4 w-4" />
          Clear Credentials
        </button>
        <button
          type="button"
          onClick={() => logout()}
          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted transition-colors hover:bg-card hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}
