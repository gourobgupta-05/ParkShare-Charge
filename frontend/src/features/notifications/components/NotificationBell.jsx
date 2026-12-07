'use client';
/**
 * Bell link with an unread badge, shown in the app menu for every role.
 */
import Link from 'next/link';
import { cn } from '@/lib/formatters';
import { useLanguage } from '@/i18n/LanguageProvider';
import useUnreadCount from '../hooks/useUnreadCount';

export default function NotificationBell({ onNavigate, className }) {
  const { t } = useLanguage();
  const { count } = useUnreadCount();
  const label = count > 0 ? t('notifications.bellUnread', { count }) : t('notifications.bell');
  const shown = count > 99 ? '99+' : String(count);

  return (
    <Link
      href="/notifications"
      onClick={onNavigate}
      aria-label={label}
      title={label}
      className={cn(
        'relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink-inverse/10 text-ink-inverse transition-colors duration-fast hover:bg-ink-inverse/20',
        className
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16z" />
        <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
      </svg>
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-1 -top-1 grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-danger px-1 text-caption font-bold leading-none text-white ring-2 ring-surface-inverse"
        >
          {shown}
        </span>
      )}
    </Link>
  );
}
