/**
 * 🔒 Shared text input with label + error. Errors say what to fix, not sorry.
 */
import { useId } from 'react';
import { cn } from '@/lib/formatters';

// Shared with Select so both controls look and behave the same.
export const FIELD_CLASSES = cn(
  'h-12 w-full rounded-[0.875rem] border-1.5 bg-surface-raised px-3.5 text-body text-ink',
  'placeholder:text-ink-subtle transition duration-fast',
  'focus:border-brand-primary focus:outline-none focus:ring-4 focus:ring-brand-primary/15 focus-visible:ring-offset-0',
  'disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-muted'
);

export default function Input({ label, error, hint, id, className, ...props }) {
  // Fallback id so the label is always tied to its field, even with no id/name.
  const autoId = useId();
  const inputId = id || props.name || autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-caption font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={cn(
          FIELD_CLASSES,
          error ? 'border-danger' : 'border-line hover:border-line-strong',
          className
        )}
        {...props}
      />
      {error ? (
        <span id={`${inputId}-error`} className="text-caption text-danger-fg">
          {error}
        </span>
      ) : (
        hint && (
          <span id={`${inputId}-hint`} className="text-caption text-ink-muted">
            {hint}
          </span>
        )
      )}
    </div>
  );
}
