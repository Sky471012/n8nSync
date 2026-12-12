import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import Button from './ui/Button';
import Input from './ui/Input';
import Modal from './ui/Modal';
import { useChat } from '../hooks/useChat';

function PasswordInput({ label, value, onChange, placeholder }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        type={visible ? 'text' : 'password'}
        label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? `Hide ${label}` : `Show ${label}`}
        className="absolute right-2 top-[34px] rounded-md p-1.5 text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        tabIndex={-1}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function ApiKeyModal({ open }) {
  const { saveApiKeys } = useChat();
  const [n8nUri, setN8nUri] = useState('');
  const [n8nApiKey, setN8nApiKey] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setN8nUri(localStorage.getItem('n8nUri') || '');
      setN8nApiKey(localStorage.getItem('n8nApiKey') || '');
      setGeminiApiKey(localStorage.getItem('geminiApiKey') || '');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const handleSave = async () => {
    if (!n8nUri.trim() || saving) return;
    setSaving(true);
    setError('');
    const result = await saveApiKeys({ n8nUri: n8nUri.trim(), n8nApiKey, geminiApiKey });
    if (!result.ok) setError(result.error);
    setSaving(false);
  };

  return (
    <Modal title="API Keys Required">
      <div className="space-y-4">
        <p className="text-center text-sm text-ink">
          Please enter your API keys to use the chat interface.
        </p>
        <p className="text-center text-xs text-muted">
          We dont store API Keys. They are saved on your local storage.
          <br />
          If using n8n on localhost:5678, expose it using ngrok http 5678.
        </p>
        <Input
          value={n8nUri}
          onChange={(event) => setN8nUri(event.target.value)}
          placeholder="Enter n8n URI (https://<name>.app.n8n.cloud) or exposed ngrok"
          aria-label="n8n URI"
        />
        <PasswordInput
          label="n8n API Key"
          value={n8nApiKey}
          onChange={setN8nApiKey}
          placeholder="Enter n8n API Key"
        />
        <PasswordInput
          label="Gemini API Key"
          value={geminiApiKey}
          onChange={setGeminiApiKey}
          placeholder="Enter Gemini API Key"
        />
        {error && (
          <p role="alert" className="text-center text-sm text-danger">
            {error}
          </p>
        )}
        <Button
          fullWidth
          onClick={handleSave}
          loading={saving}
          disabled={!n8nUri.trim() || !n8nApiKey.trim() || !geminiApiKey.trim()}
        >
          {saving ? 'Validating API Keys…' : 'Save API Keys'}
        </Button>
      </div>
    </Modal>
  );
}

export function RenameModal({ open, chat, onClose }) {
  const { renameChat } = useChat();
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && chat) setTitle(chat.title);
  }, [open, chat]);

  if (!open || !chat) return null;

  const handleSave = async () => {
    const next = title.trim();
    if (!next || next === chat.title) {
      onClose();
      return;
    }
    setSaving(true);
    await renameChat(chat.id, next);
    setSaving(false);
    onClose();
  };

  return (
    <Modal title="Rename Chat" onClose={onClose}>
      <Input
        label="Chat title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') handleSave();
        }}
        autoFocus
      />
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={handleSave} loading={saving} disabled={!title.trim()}>
          Save
        </Button>
      </div>
    </Modal>
  );
}

export function ErrorModal({ open, message, onClose }) {
  if (!open) return null;

  return (
    <Modal
      title="Error"
      onClose={onClose}
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      <p role="alert" className="whitespace-pre-wrap text-sm text-danger">
        {message}
      </p>
    </Modal>
  );
}
