/**
 * The ParkShare mark: a map pin with a charging bolt, on a green tile.
 * Decorative next to the wordmark, so it is hidden from screen readers.
 */
import { cn } from '@/lib/formatters';

// `onDark` swaps the green tile for a translucent one, for dark backgrounds.
export default function BrandMark({ onDark = false, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid h-10 w-10 shrink-0 place-items-center rounded-[0.75rem]',
        onDark ? 'bg-ink-inverse/10' : 'bg-brand-primary',
        className
      )}
    >
      <svg viewBox="0 0 40 40" className="h-7 w-7">
        <path
          className="fill-white"
          d="M20 7c-6 0-10.5 4.4-10.5 10.2C9.5 25 20 33 20 33s10.5-8 10.5-15.8C30.5 11.4 26 7 20 7z"
        />
        <path className={onDark ? 'fill-brand-secondary' : 'fill-brand-primary'} d="M21.5 11.5l-6 8h4.2l-1.4 6.5 6.2-8.4h-4.3l1.3-6.1z" />
      </svg>
    </span>
  );
}
