import { useId } from 'react';
import { cn } from '../../lib/cn';

export default function Input({ label, error, id, className, ...props }) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm text-muted">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'h-10 w-full rounded-lg border bg-canvas px-3 text-sm text-ink placeholder:text-muted transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-tint-ring',
          error ? 'border-danger' : 'border-hairline',
          className
        )}
        aria-invalid={error ? 'true' : undefined}
        {...props}
      />
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}
