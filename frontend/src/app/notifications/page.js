'use client';
/**
 * NOTIFICATIONS — the in-app inbox for every role. Updates live: a new
 * notification, or one read in another tab, reloads the list.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import PageHeader from '@/components/ui/PageHeader';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Spinner';
import { cn } from '@/lib/formatters';
import { SOCKET_EVENTS } from '@/lib/constants';
import { useLanguage } from '@/i18n/LanguageProvider';
import NotificationItem from '@/features/notifications/components/NotificationItem';
import useUserChannel from '@/features/notifications/hooks/useUserChannel';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '@/features/notifications/api/notifications.api';

const PAGE_SIZE = 20;

function NotificationsScreen() {
  const { t } = useLanguage();
  const [filter, setFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMore, setIsMore] = useState(false);
  const [isMarking, setIsMarking] = useState(false);
  const [error, setError] = useState(null);
  const timer = useRef(null);

  const params = useCallback(
    (p) => ({ page: p, limit: PAGE_SIZE, unread: filter === 'unread' ? 'true' : undefined }),
    [filter]
  );

  // Back to the newest page — used on first load, filter change and live updates.
  const load = useCallback(
    (silent = false) => {
      if (!silent) setIsLoading(true);
      setError(null);
      return listNotifications(params(1))
        .then((d) => {
          setItems(d.items || []);
          setPage(1);
          setPages(d.pages || 1);
          setTotal(d.total || 0);
        })
        .catch((err) => setError(err.message))
        .finally(() => setIsLoading(false));
    },
    [params]
  );

  useEffect(() => {
    load();
  }, [load]);

  useUserChannel(SOCKET_EVENTS.NOTIFICATION_PUSH, () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => load(true), 250);
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  function loadMore() {
    const next = page + 1;
    setIsMore(true);
    listNotifications(params(next))
      .then((d) => {
        setItems((prev) => {
          const seen = new Set(prev.map((n) => n._id));
          return [...prev, ...(d.items || []).filter((n) => !seen.has(n._id))];
        });
        setPage(next);
        setPages(d.pages || 1);
        setTotal(d.total || 0);
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsMore(false));
  }

  function open(n) {
    if (n.isRead) return;
    setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
    markNotificationRead(n._id).catch(() => {});
  }

  async function markAll() {
    setIsMarking(true);
    try {
      await markAllNotificationsRead();
      await load(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsMarking(false);
    }
  }

  const hasUnread = items.some((n) => !n.isRead);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('notifications.title')}
        description={t('notifications.desc')}
        actions={
          <Button variant="outline" size="sm" onClick={markAll} isLoading={isMarking} disabled={!hasUnread || isMarking}>
            {t('notifications.markAll')}
          </Button>
        }
      />

      <div role="tablist" aria-label={t('notifications.filterLabel')} className="flex gap-2">
        {['all', 'unread'].map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              'rounded-full px-4 py-2 text-caption font-medium transition-colors duration-fast',
              filter === f ? 'bg-surface-inverse text-ink-inverse' : 'bg-surface-sunken text-ink-muted hover:text-ink'
            )}
          >
            {t(`notifications.filters.${f}`)}
          </button>
        ))}
      </div>

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <SkeletonList label={t('notifications.loading')} count={4} />
      ) : items.length === 0 ? (
        <EmptyState
          title={filter === 'unread' ? t('notifications.emptyUnread') : t('notifications.empty')}
          description={t('notifications.emptyBody')}
        />
      ) : (
        <>
          <ul className="flex flex-col gap-2" aria-live="polite">
            {items.map((n) => (
              <li key={n._id}>
                <NotificationItem notification={n} onOpen={open} />
              </li>
            ))}
          </ul>
          {page < pages && items.length < total && (
            <Button variant="ghost" onClick={loadMore} isLoading={isMore} className="self-center">
              {t('notifications.loadMore')}
            </Button>
          )}
        </>
      )}
    </main>
  );
}

export default function NotificationsPage() {
  return (
    <ProtectedRoute>
      <NotificationsScreen />
    </ProtectedRoute>
  );
}
