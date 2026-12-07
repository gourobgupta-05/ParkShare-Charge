'use client';
/**
 * EN | বাংলা — a two-segment pill. Each label is set in its own script and
 * tagged with its own lang, so screen readers pronounce both correctly.
 * `onDark` is for the dark side menu and the green auth panel.
 */
import { useLanguage } from './LanguageProvider';
import { cn } from '@/lib/formatters';

const OPTIONS = [
  { value: 'en', label: 'EN', className: 'font-display tracking-wide' },
  { value: 'bn', label: 'বাংলা', className: 'font-bangla' },
];

export default function LanguageToggle({ onDark = false, className }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <div
      role="group"
      aria-label={t('lang.label')}
      className={cn(
        'inline-flex h-9 shrink-0 items-center rounded-full p-0.5',
        onDark ? 'bg-ink-inverse/10 ring-1 ring-ink-inverse/15' : 'bg-surface-sunken ring-1 ring-line',
        className
      )}
    >
      {OPTIONS.map((o) => {
        const active = lang === o.value;
        return (
          <button
            key={o.value}
            type="button"
            lang={o.value}
            aria-pressed={active}
            onClick={() => setLang(o.value)}
            className={cn(
              'h-8 min-w-[2.75rem] rounded-full px-3 text-caption font-semibold leading-none transition-colors',
              o.className,
              active
                ? 'bg-brand-accent text-ink shadow-1'
                : onDark
                  ? 'text-ink-inverse/80 hover:text-ink-inverse'
                  : 'text-ink-muted hover:text-ink'
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
