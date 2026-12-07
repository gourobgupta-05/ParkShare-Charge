'use client';
/**
 * SPACE DETAIL & BOOKING — composite screen
 *
 * ⚠️ SHARED SCREEN, currently assembled by Gourob Gupta [GG].
 * Four of its five panels are [GG]-owned (calendar, interval picker, tariff
 * estimator, reviews); MallHoursNotice is imported read-only from [TDN].
 * This was the missing link behind [TDN]'s "View & book" button, so the
 * booking flow was unreachable without it. When the frozen composite shell is
 * introduced, this file becomes that shell — the panels stay as they are.
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Alert from '@/components/ui/Alert';
import Card, { CardHeader, CardBody } from '@/components/ui/Card';
import Money from '@/components/ui/Money';
import Icon from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Spinner';
import BayTile from '@/components/space/BayTile';
import { PROPERTY_TYPE } from '@/lib/constants';
import { cn } from '@/lib/formatters';
import { useAuth } from '@/context/AuthContext';

import useSlotAvailability from '@/features/calendar/hooks/useSlotAvailability';
import AvailabilityCalendar from '@/features/calendar/components/AvailabilityCalendar';
import IntervalPicker from '@/features/calendar/components/IntervalPicker';
import TariffEstimator from '@/features/tariff/components/TariffEstimator';
import ReviewList from '@/features/reviews/components/ReviewList';
import MallHoursNotice from '@/features/mall-hours/components/MallHoursNotice';
import { getPropertyDetail } from '@/features/geo-search/api/geoSearch.api';
import { useLanguage } from '@/i18n/LanguageProvider';

export default function SpaceDetailPage() {
  const { t } = useLanguage();
  const { spaceId } = useParams();
  const { isAuthenticated } = useAuth();

  const [property, setProperty] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [hoursBlocked, setHoursBlocked] = useState(false);

  const {
    date, setDate, day, isLoading, error,
    selectedIndexes, toggleSlot, clearSelection, selection, reload,
  } = useSlotAvailability(spaceId);

  useEffect(() => {
    if (!spaceId) return;
    getPropertyDetail(spaceId)
      .then(setProperty)
      .catch((err) => setLoadError(err.message));
  }, [spaceId]);

  if (loadError) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-10">
        <Alert tone="danger">{loadError}</Alert>
        <Link href="/search" className="mt-4 inline-flex items-center gap-1 font-medium text-ink-brand underline underline-offset-4">
          {t('space.back')}
        </Link>
      </main>
    );
  }

  if (!property) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6" aria-busy="true">
        <p className="sr-only">{t('space.loading')}</p>
        <Skeleton className="h-44 w-full rounded-lg sm:h-56" />
        <Skeleton className="mt-6 h-9 w-2/3 max-w-md" />
        <Skeleton className="mt-3 h-5 w-1/2 max-w-sm" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-80 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      </main>
    );
  }

  const isMall = property.propertyType === PROPERTY_TYPE.MALL;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <Link href="/search" className="inline-flex items-center gap-1.5 rounded text-caption font-medium text-ink-muted hover:text-ink">
        <Icon name="arrow" className="h-4 w-4 rotate-180" />
        {t('space.back')}
      </Link>

      {/* --------------------------------------------------------- banner */}
      <header className="mt-4 overflow-hidden rounded-lg border border-line bg-surface-raised shadow-1">
        <div className="h-36 sm:h-44">
          <BayTile isMall={isMall} hasCharger={property.hasCharger} />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 p-5 sm:p-6">
          <div className="min-w-0">
            <span
              className={cn(
                'inline-block rounded-full px-2.5 py-1 text-caption font-medium',
                isMall ? 'bg-property-mall text-ink' : 'bg-property-residential text-white'
              )}
            >
              {isMall ? t('common.mall') : t('common.residential')}
            </span>
            <h1 className="mt-2 text-display-lg">{property.title}</h1>
            <p className="mt-1 flex items-start gap-1.5 text-body text-ink-muted">
              <Icon name="pin" className="mt-0.5 h-4 w-4" />
              {[property.address?.line1, property.address?.area, property.address?.city].filter(Boolean).join(', ')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {property.hasCharger && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary-subtle px-3 py-1 text-caption font-medium text-ink-brand">
                  <Icon name="bolt" filled className="h-3.5 w-3.5" />
                  <span className="numeric">{property.chargerSpec?.kw ?? '—'} kW</span>
                  {property.chargerSpec?.connectorType && <span>{property.chargerSpec.connectorType.replace(/_/g, ' ')}</span>}
                </span>
              )}
              {property.backupPower && (
                <span className="rounded-full bg-info-subtle px-3 py-1 text-caption font-medium text-info-fg">
                  {t(property.backupType === 'GENERATOR' ? 'space.backupGenerator' : 'space.backupIps')}
                </span>
              )}
              {property.avgRating > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-accent-subtle px-3 py-1 text-caption font-medium text-ink-accent">
                  <Icon name="star" filled className="h-3.5 w-3.5" />
                  <span className="numeric">{property.avgRating.toFixed(1)}</span>
                  <span className="text-ink-muted">({property.ratingCount})</span>
                </span>
              )}
              {(property.amenities || []).map((a) => (
                <span key={a} className="rounded-full bg-surface-sunken px-3 py-1 text-caption capitalize text-ink-muted">
                  {t(`amenities.${a}`, a.replace(/_/g, ' ').toLowerCase())}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-surface-sunken px-5 py-3 text-right">
            <Money poisha={property.pricePerHourPoisha} className="font-mono text-display font-medium text-ink" />
            <p className="text-caption text-ink-muted">{t('common.perHour')}</p>
          </div>
        </div>
        {property.description && (
          <div className="border-t border-line px-5 py-4 sm:px-6">
            <p className="max-w-[65ch] text-body text-ink-muted">{property.description}</p>
          </div>
        )}
      </header>

      <MallHoursNotice
        property={property}
        window={selection ? { startAt: selection.startAt, endAt: selection.endAt } : undefined}
        onVerdict={(v) => setHoursBlocked(v?.allowed === false)}
        className="mt-4"
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader title={t('space.pickTitle')} subtitle={t('space.pickSub')} />
            <CardBody>
              <AvailabilityCalendar
                date={date}
                onDateChange={setDate}
                day={day}
                isLoading={isLoading}
                error={error}
                selectedIndexes={selectedIndexes}
                onToggleSlot={toggleSlot}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('space.reviews')} />
            <CardBody>
              <ReviewList propertyId={spaceId} />
            </CardBody>
          </Card>
        </section>

        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
          <TariffEstimator propertyId={spaceId} selection={selection} />

          {isAuthenticated ? (
            <IntervalPicker
              propertyId={spaceId}
              selection={selection}
              onClear={clearSelection}
              onConflict={reload}
              mallHoursBlocked={hoursBlocked}
            />
          ) : (
            <Alert tone="info">
              {t('space.holdBefore')}
              <Link href={`/login?next=/space/${spaceId}`} className="font-medium underline">{t('space.holdLink')}</Link>
              {t('space.holdAfter')}
            </Alert>
          )}
        </aside>
      </div>
    </main>
  );
}
