'use client';
/**
 * MY BOOKINGS — OWNER: Gourob Gupta [GG]
 */
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { ROLES, BOOKING_STATUS, SOCKET_EVENTS } from '@/lib/constants';
import { SkeletonCard } from '@/components/ui/Spinner';
import PageHeader from '@/components/ui/PageHeader';
import Alert from '@/components/ui/Alert';
import { buttonStyles } from '@/components/ui/Button';
import UpcomingBookings from '@/features/calendar/components/UpcomingBookings';
import { listBookings } from '@/features/calendar/api/calendar.api';
import useUserChannel from '@/features/notifications/hooks/useUserChannel';
import { useLanguage } from '@/i18n/LanguageProvider';

const FILTERS = [
  { value: '', label: 'All', key: 'all' },
  { value: BOOKING_STATUS.PENDING_PAYMENT, label: 'Unpaid', key: BOOKING_STATUS.PENDING_PAYMENT },
  { value: BOOKING_STATUS.CONFIRMED, label: 'Confirmed', key: BOOKING_STATUS.CONFIRMED },
  { value: BOOKING_STATUS.ACTIVE, label: 'Active', key: BOOKING_STATUS.ACTIVE },
  { value: BOOKING_STATUS.COMPLETED, label: 'Completed', key: BOOKING_STATUS.COMPLETED },
];

function BookingsScreen() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const isHost = user.role === ROLES.HOST;
  const scope = isHost ? 'host' : 'driver';

  const [status, setStatus] = useState('');
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    setError(null);
    listBookings({ scope, status: status || undefined })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [scope, status]);

  useEffect(load, [load]);

  // Live: any of my bookings changed status — refresh the list in place.
  useUserChannel(SOCKET_EVENTS.BOOKING_STATUS_CHANGED, () => {
    listBookings({ scope, status: status || undefined }).then(setData).catch(() => {});
  });

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={isHost ? t('bookings.titleHost') : t('bookings.titleDriver')}
        description={isHost ? t('bookings.descHost') : t('bookings.descDriver')}
        actions={!isHost && <Link href="/search" className={buttonStyles({ size: 'sm', variant: 'outline' })}>{t('bookings.findParking')}</Link>}
      />

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t('bookings.filterAria')}>
        {FILTERS.map((f) => (
          <button
            key={f.value || 'all'}
            type="button"
            onClick={() => setStatus(f.value)}
            aria-pressed={status === f.value}
            className={`shrink-0 rounded-full border-1.5 px-4 py-2 text-caption font-medium transition-colors duration-fast ${
              status === f.value
                ? 'border-ink bg-ink text-ink-inverse'
                : 'border-line bg-surface-raised text-ink-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            {t(`bookings.filter.${f.key}`, f.label)}
          </button>
        ))}
      </div>

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <span className="sr-only">{t('bookings.loading')}</span>
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      ) : (
        <UpcomingBookings
          bookings={data?.items || []}
          scope={scope}
          emptyAction={
            !isHost && <Link href="/search" className={buttonStyles({ size: 'sm' })}>{t('bookings.findSpace')}</Link>
          }
        />
      )}
    </main>
  );
}

export default function BookingsPage() {
  return (
    <ProtectedRoute>
      <BookingsScreen />
    </ProtectedRoute>
  );
}
