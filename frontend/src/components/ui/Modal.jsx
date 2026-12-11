import { useEffect } from 'react';
import { X } from 'lucide-react';
import Button from './Button';
import { cn } from '../../lib/cn';

export default function Modal({ title, onClose, footer, className, children }) {
  useEffect(() => {
    if (!onClose) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-canvas p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={cn('w-full max-w-md rounded-lg border border-hairline bg-surface', className)}>
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <h2 className="text-base font-semibold tracking-tight text-ink">{title}</h2>
          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close dialog">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <div className="px-5 py-5">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-hairline px-5 py-4">{footer}</div>
        )}
      </div>
    </div>
  );
}
