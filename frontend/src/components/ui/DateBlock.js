'use client';
/**
 * A compact calendar block (weekday, day number, month) for lists of dated
 * items such as bookings. Uses the platform timezone, like every other date.
 */
import { PLATFORM } from '@/lib/constants';
import { cn } from '@/lib/formatters';
import { useLanguage } from '@/i18n/LanguageProvider';

// Bangla month and weekday names, but Latin digits so dates stay easy to scan.
const LOCALES = { en: 'en-GB', bn: 'bn-BD-u-nu-latn' };
const part = (iso, opts, lang = 'en') =>
  new Intl.DateTimeFormat(LOCALES[lang] || 'en-GB', { timeZone: PLATFORM.TIMEZONE, ...opts }).format(new Date(iso));

export default function DateBlock({ iso, tone = 'default', className }) {
  const { lang } = useLanguage();
  return (
    <span
      className={cn(
        'flex w-14 shrink-0 flex-col items-center rounded-[0.875rem] py-1.5 text-center',
        tone === 'live' ? 'bg-brand-primary text-white' : tone === 'muted' ? 'bg-surface-sunken text-ink-muted' : 'bg-brand-primary-subtle text-ink-brand',
        className
      )}
    >
      <span className="text-caption font-medium">{part(iso, { weekday: 'short' }, lang)}</span>
      <span className="font-display text-display font-bold leading-none">{part(iso, { day: 'numeric' }, lang)}</span>
      <span className="text-caption">{part(iso, { month: 'short' }, lang)}</span>
    </span>
  );
}
