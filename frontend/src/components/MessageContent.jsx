import { useState } from 'react';
import { AlertTriangle, Check, ChevronDown, Copy } from 'lucide-react';
import { cn } from '../lib/cn';

/* ---------- helpers ported from legacy script.js ---------- */

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeUrl(url) {
  const trimmed = url.trim();
  if (/^(https?:|mailto:|\/|#)/i.test(trimmed)) return trimmed;
  return null;
}

// Legacy renderMarkdown port: escape the raw text first (legacy only escaped
// code blocks; escaping everything is equivalent for text nodes and closes an
// XSS hole), then apply the same transform chain.
function markdownToHtml(text) {
  let html = escapeHtml(text)
    .replace(/^### (.*$)/gm, '<h3>$1</h3>')
    .replace(/^## (.*$)/gm, '<h2>$1</h2>')
    .replace(/^# (.*$)/gm, '<h1>$1</h1>')
    .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, label, url) => {
      const href = safeUrl(url);
      if (!href) return match;
      return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    })
    .replace(/^[\s]*[-*+][\s]+(.*)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');

  if (!html.startsWith('<h') && !html.startsWith('<ul') && !html.startsWith('<ol')) {
    html = `<p>${html}</p>`;
  }
  return html;
}

const JSON_BLOCK = /```json\s*([\s\S]*?)\s*```|json```\s*([\s\S]*?)\s*```/g;

function splitJsonBlocks(text) {
  const parts = [];
  let lastIndex = 0;
  let match;

  JSON_BLOCK.lastIndex = 0;
  while ((match = JSON_BLOCK.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    parts.push({ type: 'json', value: (match[1] || match[2] || '').trim() });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return parts;
}

/* ---------- code block with copy ---------- */

function CodeBlock({ code, label }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const area = document.createElement('textarea');
      area.value = code;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-hairline bg-card">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-2">
        <span className="text-xs font-medium text-muted">{label}</span>
        <button
          type="button"
          onClick={copy}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
            copied ? 'text-ink' : 'text-muted hover:bg-hairline hover:text-ink'
          )}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="max-h-96 overflow-auto px-4 py-3">
        <pre className="text-sm leading-relaxed text-ink">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

/* ---------- thoughts (thinking) block ---------- */

function ThoughtsBlock({ thoughts }) {
  const [open, setOpen] = useState(true);

  return (
    <div className="mb-3 rounded-lg border border-hairline bg-card">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open ? '' : '-rotate-90')} />
        Thinking…
      </button>
      {open && (
        <div className="space-y-2 border-t border-hairline px-3 py-3">
          {thoughts.map((thought, index) => (
            <p
              key={index}
              className={cn(
                'whitespace-pre-wrap text-xs leading-relaxed',
                thought.type === 'error' ? 'text-danger' : 'text-muted'
              )}
            >
              {thought.content}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- message content ---------- */

export default function MessageContent({ message }) {
  if (message.error) {
    return (
      <div className="flex items-start gap-2 text-sm text-danger">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="whitespace-pre-wrap">{message.content}</span>
      </div>
    );
  }

  const parts = message.content ? splitJsonBlocks(message.content) : [];

  return (
    <div className="text-sm leading-relaxed text-ink">
      {message.thoughts.length > 0 && <ThoughtsBlock thoughts={message.thoughts} />}

      {message.streaming && message.showLoader && (
        <div className="flex items-center gap-2 py-1" aria-label="Assistant is thinking">
          <span className="h-2 w-2 animate-pulse rounded-full bg-muted" />
        </div>
      )}

      {parts.map((part, index) =>
        part.type === 'json' ? (
          <CodeBlock key={index} {...formatJson(part.value)} />
        ) : (
          <span key={index} dangerouslySetInnerHTML={{ __html: markdownToHtml(part.value) }} />
        )
      )}
    </div>
  );
}

function formatJson(raw) {
  try {
    return { label: 'JSON', code: JSON.stringify(JSON.parse(raw), null, 2) };
  } catch {
    return { label: 'Code Block', code: raw };
  }
}
