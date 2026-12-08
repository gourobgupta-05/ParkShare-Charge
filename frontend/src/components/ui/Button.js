/**
 * 🔒 Shared button. Use this everywhere instead of styling a <button>.
 * Variants carry meaning: primary = the main action, danger = destructive.
 */
import { cn } from '@/lib/formatters';

// Solid variants sit on a darker "pressed base" and lift 1px on hover.
const SOLID = 'shadow-press hover:-translate-y-px active:translate-y-0 active:shadow-none';

const VARIANTS = {
  primary: `bg-brand-primary text-white hover:bg-brand-primary-hover ${SOLID}`,
  secondary: `bg-surface-inverse text-ink-inverse hover:bg-ink-muted ${SOLID}`,
  outline: 'border-2 border-ink bg-transparent text-ink hover:bg-ink hover:text-ink-inverse',
  // For dark panels (bg-surface-inverse): light outline that fills on hover,
  // with the focus ring's offset matched to the dark background.
  'outline-inverse':
    'border-2 border-ink-inverse/70 bg-transparent text-ink-inverse hover:border-ink-inverse hover:bg-ink-inverse hover:text-ink focus-visible:ring-offset-surface-inverse',
  ghost: 'text-ink-muted hover:bg-surface-sunken hover:text-ink',
  danger: `bg-danger text-white hover:bg-danger-fg ${SOLID}`,
  // Marigold is a fill only: ink text on top, never white.
  accent: `bg-brand-accent text-ink hover:brightness-95 ${SOLID}`,
};

const BASE = cn(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-display',
  'transition duration-fast disabled:pointer-events-none disabled:opacity-50'
);

const SIZES = {
  sm: 'h-9 px-4 text-btn-sm',
  md: 'h-11 px-5 text-btn-md',
  lg: 'h-[3.25rem] px-7 text-btn-lg',
};

/**
 * The same look for a <Link> or <a>, so a link that acts as a button isn't
 * wrapped in a real <button> (nested interactive elements).
 *   <Link href="/search" className={buttonStyles({ size: 'lg' })}>Find parking</Link>
 */
export function buttonStyles({ variant = 'primary', size = 'md', fullWidth = false, className } = {}) {
  return cn(BASE, VARIANTS[variant], SIZES[size], fullWidth && 'w-full', className);
}

export default function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  fullWidth = false,
  className,
  children,
  disabled,
  ...props
}) {
  return (
    <button
      className={buttonStyles({ variant, size, fullWidth, className })}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
