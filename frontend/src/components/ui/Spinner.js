/** 🔒 Shared loading indicator, plus a skeleton block for content-shaped loading. */
import { cn } from '@/lib/formatters';

export default function Spinner({ label = null, size = 'md' }) {
  const dims = { sm: 'h-4 w-4 border-2', md: 'h-7 w-7 border-3', lg: 'h-10 w-10 border-4' }[size];
  return (
    <div className="flex flex-col items-center gap-3" role="status" aria-live="polite">
      <span className={`${dims} animate-spin rounded-full border-brand-primary-subtle border-t-brand-primary`} />
      {label ? (
        <span className="text-caption text-ink-muted">{label}</span>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );
}

/**
 * A grey placeholder in the shape of the content that is loading.
 *   <Skeleton className="h-6 w-40" />
 */
export function Skeleton({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn('relative block overflow-hidden rounded-md bg-surface-sunken', className)}
    >
      <span className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-surface-raised/70 to-transparent" />
    </span>
  );
}

/** A card-shaped skeleton for lists that are still loading. */
export function SkeletonCard({ lines = 2 }) {
  return (
    <div className="rounded-lg border border-line bg-surface-raised p-5" role="status" aria-label="Loading">
      <Skeleton className="h-5 w-1/2" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn('mt-3 h-4', i % 2 ? 'w-2/3' : 'w-5/6')} />
      ))}
    </div>
  );
}

/** A stack of card skeletons with a spoken label, for whole lists or pages. */
export function SkeletonList({ label = 'Loading', count = 3, lines = 2 }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} lines={lines} />
      ))}
    </div>
  );
}
