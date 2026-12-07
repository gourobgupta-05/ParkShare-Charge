/** 🔒 Shared select. Same API as Input. */
import { useId } from 'react';
import { cn } from '@/lib/formatters';
import { FIELD_CLASSES } from './Input';

export default function Select({ label, error, options = [], id, className, ...props }) {
  // Fallback id so the label is always tied to its field, even with no id/name.
  const autoId = useId();
  const selectId = id || props.name || autoId;
  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-caption font-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={Boolean(error)}
          className={cn(
            FIELD_CLASSES,
            'appearance-none pr-10',
            error ? 'border-danger' : 'border-line hover:border-line-strong',
            className
          )}
          {...props}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-ink-muted"
          strokeWidth="2.5"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>
      {error && <span className="text-caption text-danger-fg">{error}</span>}
    </div>
  );
}
