'use client';
/**
 * UPCOMING BOOKINGS — OWNER: Gourob Gupta [GG]
 * Drops into the driver's bookings list or the host dashboard; the `scope`
 * prop switches which side of the booking is shown.
 */
import Link from 'next/link';
import StatusBadge from '@/components/ui/StatusBadge';
import Money from '@/components/ui/Money';
import EmptyState from '@/components/ui/EmptyState';
import DateBlock from '@/components/ui/DateBlock';
import { BOOKING_STATUS } from '@/lib/constants';
import { formatTime, formatDuration, cn } from '@/lib/formatters';
import { useLanguage, formatDurationT } from '@/i18n/LanguageProvider';

const DEAD = [BOOKING_STATUS.CANCELLED, BOOKING_STATUS.EXPIRED];

export default function UpcomingBookings({ bookings = [], scope = 'driver', emptyAction }) {
  const { t } = useLanguage();
  if (!bookings.length) {
    return (
      <EmptyState
        title={t('bookings.emptyTitle')}
        description={
          scope === 'host'
            ? t('bookings.emptyHost')
            : t('bookings.emptyDriver')
        }
        action={emptyAction}
      />
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {bookings.map((b) => {
        const minutes = Math.round((new Date(b.endAt) - new Date(b.startAt)) / 60000);
        const counterparty = scope === 'host' ? b.driverId : b.hostId;
        const live = b.status === BOOKING_STATUS.ACTIVE;
        const dead = DEAD.includes(b.status);

        return (
          <li key={b._id}>
            <Link
              href={`/bookings/${b._id}`}
              className={cn(
                'flex items-center gap-4 rounded-lg border-2 bg-surface-raised p-3 pr-4 transition-colors duration-fast sm:p-4',
                live ? 'border-brand-primary' : 'border-line hover:border-line-strong'
              )}
            >
              <DateBlock iso={b.startAt} tone={live ? 'live' : dead ? 'muted' : 'default'} />
              <div className="min-w-0 flex-1">
                <p className={cn('truncate font-display text-h2 leading-tight', dead ? 'text-ink-muted' : 'text-ink')}>
                  {b.propertyId?.title || t('bookings.space')}
                </p>
                <p className="numeric mt-0.5 text-caption text-ink-muted">
                  {t('bookings.timeRange', { start: formatTime(b.startAt), end: formatTime(b.endAt), duration: formatDurationT(minutes, t) })}
                </p>
                {(counterparty?.businessName || counterparty?.name) && (
                  <p className="mt-0.5 truncate text-caption text-ink-muted">
                    {scope === 'host' ? t('bookings.driver') : t('bookings.host')}
                    {counterparty.businessName || counterparty.name}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-end gap-2">
                <StatusBadge status={b.status} />
                {b.pricing?.totalPoisha > 0 && <Money poisha={b.pricing.totalPoisha} className="text-body text-ink" />}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
