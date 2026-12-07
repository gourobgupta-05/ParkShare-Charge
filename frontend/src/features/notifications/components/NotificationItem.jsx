'use client';
/**
 * One inbox row. Unread rows carry a dot and a tinted edge; following the
 * deep link marks the notification read.
 */
import Link from 'next/link';
import { cn, formatDateTime } from '@/lib/formatters';
import { useLanguage } from '@/i18n/LanguageProvider';

const TYPE_STYLE = {
  BOOKING: 'bg-brand-primary-subtle text-brand-primary',
  PAYMENT: 'bg-success-subtle text-success-fg',
  CHAT: 'bg-info-subtle text-info-fg',
  PENALTY: 'bg-danger-subtle text-danger-fg',
  VERIFICATION: 'bg-warning-subtle text-warning-fg',
  SYSTEM: 'bg-surface-sunken text-ink-muted',
};

/** Server text is the fallback; known events carry a key for a translation. */
export function useNotificationText() {
  const { t } = useLanguage();
  return (n) => {
    const i18n = n.meta?.i18n;
    if (!i18n?.key) return { title: n.title, body: n.body };
    const vars = { ...(i18n.vars || {}), count: n.meta?.count ?? i18n.vars?.count };
    const base = `notifications.msg.${i18n.key}`;
    const multi = i18n.key.startsWith('chat.') && Number(n.meta?.count) > 1;
    return {
      title: t(`${base}.title`, n.title, vars),
      body: t(multi ? `${base}.bodyMany` : `${base}.body`, n.body, vars),
    };
  };
}

export default function NotificationItem({ notification: n, onOpen }) {
  const { t } = useLanguage();
  const text = useNotificationText()(n);
  const unread = !n.isRead;

  const content = (
    <div className="flex items-start gap-3">
      <span className={cn('mt-0.5 shrink-0 rounded-full px-2.5 py-1 text-caption font-medium', TYPE_STYLE[n.type] || TYPE_STYLE.SYSTEM)}>
        {t(`notifications.types.${n.type}`, n.type)}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('text-body text-ink', unread ? 'font-semibold' : 'font-medium')}>{text.title}</p>
        {text.body && <p className="mt-0.5 text-body text-ink-muted">{text.body}</p>}
        <p className="mt-1 text-caption text-ink-subtle">
          <time dateTime={n.updatedAt || n.createdAt}>{formatDateTime(n.updatedAt || n.createdAt)}</time>
        </p>
      </div>
      {unread && (
        <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-primary">
          <span className="sr-only">{t('notifications.unread')}</span>
        </span>
      )}
    </div>
  );

  const box = cn(
    'block rounded-lg border px-4 py-3 transition-colors duration-fast',
    unread ? 'border-brand-primary/40 bg-surface-raised' : 'border-line bg-surface',
    n.deepLink && 'hover:border-brand-primary'
  );

  if (!n.deepLink) {
    return (
      <button type="button" onClick={() => onOpen(n)} className={cn(box, 'w-full text-left')}>
        {content}
      </button>
    );
  }
  return (
    <Link href={n.deepLink} onClick={() => onOpen(n)} className={box}>
      {content}
    </Link>
  );
}
