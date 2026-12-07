/** 🔒 Shared surface container. */
import { cn } from '@/lib/formatters';

export default function Card({ className, children, inverse = false, ...props }) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-lg border shadow-1',
        inverse
          ? 'border-transparent bg-surface-inverse text-ink-inverse'
          : 'border-line bg-surface-raised',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <h3 className="font-display text-h2">{title}</h3>
        {subtitle && <p className="mt-0.5 text-caption text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardBody({ className, children }) {
  return <div className={cn('px-5 py-5 sm:px-6', className)}>{children}</div>;
}
