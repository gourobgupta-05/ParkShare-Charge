'use client';
/**
 * BOOKING DETAIL — assembled by Gourob Gupta [GG]
 * Shows the slot-lock countdown, fare breakdown and the escrow payment panel
 * imported read-only from [TDN]. Other members' session panels slot in here
 * later without touching the [GG]-owned pieces.
 */
import PromoCodeField from '@/features/promo/components/PromoCodeField';
import GeofenceCheckInBanner from '@/features/geofence/components/GeofenceCheckInBanner';
import ChargingSessionPanel from '@/features/iot-grid/components/ChargingSessionPanel';
import ChatDrawer from '@/features/chat/components/ChatDrawer';
import PenaltyCountdown from '@/features/penalty/components/PenaltyCountdown';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import { Skeleton } from '@/components/ui/Spinner';
import PageHeader from '@/components/ui/PageHeader';
import DateBlock from '@/components/ui/DateBlock';
import Icon from '@/components/ui/Icon';
import Alert from '@/components/ui/Alert';
import Button, { buttonStyles } from '@/components/ui/Button';
import Card, { CardHeader, CardBody } from '@/components/ui/Card';
import StatusBadge from '@/components/ui/StatusBadge';
import { BOOKING_STATUS, SOCKET_EVENTS } from '@/lib/constants';
import { formatTime } from '@/lib/formatters';

import SlotLockNotice from '@/features/calendar/components/SlotLockNotice';
import FareBreakdown from '@/features/tariff/components/FareBreakdown';
import MeteredBillingCard from '@/features/tariff/components/MeteredBillingCard';
import DownloadInvoiceButton from '@/features/invoices/components/DownloadInvoiceButton';
import EscrowPaymentPanel from '@/features/escrow/components/EscrowPaymentPanel';
import { getBooking, cancelBooking } from '@/features/calendar/api/calendar.api';
import useUserChannel from '@/features/notifications/hooks/useUserChannel';
import { priceBooking } from '@/features/tariff/api/tariff.api';
import { useLanguage, formatDurationT } from '@/i18n/LanguageProvider';

function BookingScreen() {
  const { t } = useLanguage();
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setIsLoading(true);
    getBooking(id)
      .then(setBooking)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [id]);

  useEffect(load, [load]);

  // Background refresh: keeps live panels (charging chart, chat) mounted.
  const refresh = useCallback(() => {
    getBooking(id).then(setBooking).catch(() => {});
  }, [id]);

  // Live: the other party (or a worker) moved this booking — re-read it.
  useUserChannel(SOCKET_EVENTS.BOOKING_STATUS_CHANGED, (e) => {
    if (String(e?.bookingId) === String(id)) refresh();
  });

  // An unpaid booking with no price yet needs one before escrow can charge it.
  useEffect(() => {
    if (!booking) return;
    if (booking.status !== BOOKING_STATUS.PENDING_PAYMENT) return;
    if (booking.pricing?.totalPoisha > 0) return;

    priceBooking(booking._id)
      .then((data) => setBooking((b) => ({ ...b, pricing: data.pricing })))
      .catch(() => {}); // the payment panel surfaces the problem if it persists
    // Deliberately keyed on these three fields only: re-pricing on every booking
    // change would loop, because the effect itself updates the booking.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking?._id, booking?.status, booking?.pricing?.totalPoisha]);

  async function cancel() {
    setBusy(true);
    try {
      await cancelBooking(id);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 lg:py-10" aria-busy="true">
        <span className="sr-only">{t('booking.loading')}</span>
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-36 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </main>
    );
  }
  if (error && !booking) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-10 sm:px-6">
        <Alert tone="danger" title={t('booking.openFailed')}>{error}</Alert>
        <Link href="/bookings" className={buttonStyles({ variant: 'outline', size: 'sm', className: 'self-start' })}>{t('booking.backToList')}</Link>
      </main>
    );
  }
  if (!booking) return null;

  const minutes = Math.round((new Date(booking.endAt) - new Date(booking.startAt)) / 60000);
  const isUnpaid = booking.status === BOOKING_STATUS.PENDING_PAYMENT;
  const isFinished = [BOOKING_STATUS.COMPLETED, BOOKING_STATUS.OVERSTAY].includes(booking.status);

  const property = booking.propertyId || {};
  const isLive = [BOOKING_STATUS.ACTIVE, BOOKING_STATUS.OVERSTAY].includes(booking.status);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader back={{ href: '/bookings', label: t('booking.allBookings') }} title={property.title || t('booking.booking')} />

      {/* ------------------------------------------------- the ticket */}
      <section
        aria-label={t('booking.summary')}
        className={`flex flex-wrap items-center gap-4 rounded-lg border-2 bg-surface-raised p-4 sm:p-5 ${isLive ? 'border-brand-primary' : 'border-line'}`}
      >
        <DateBlock iso={booking.startAt} tone={isLive ? 'live' : 'default'} />
        <div className="min-w-0 flex-1">
          <p className="numeric font-display text-display text-ink">
            {t('booking.range', { start: formatTime(booking.startAt), end: formatTime(booking.endAt) })}
          </p>
          <p className="text-caption text-ink-muted">{t('booking.durationTz', { duration: formatDurationT(minutes, t) })}</p>
          {(property.address?.area || property.address?.line1) && (
            <p className="mt-1 flex items-center gap-1 text-caption text-ink-muted">
              <Icon name="pin" className="h-3.5 w-3.5" />
              {[property.address?.line1, property.address?.area].filter(Boolean).join(', ')}
            </p>
          )}
        </div>
        <StatusBadge status={booking.status} />
      </section>

      {error && <Alert tone="danger">{error}</Alert>}

      <SlotLockNotice createdAt={booking.createdAt} status={booking.status} />

      {/* --------------------------------------------- live session */}
      {isLive && (
        <>
          <ChargingSessionPanel booking={booking} onStopped={refresh} />
          <PenaltyCountdown booking={booking} onCheckedOut={load} />
        </>
      )}

      {/* ----------------------------------------- arriving / check-in */}
      {[BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.EN_ROUTE].includes(booking.status) && (
        <>
          <GeofenceCheckInBanner booking={booking} onCheckedIn={load} />
          <Link href={`/navigate/${booking._id}`} className={buttonStyles({ variant: 'outline', fullWidth: true })}>
            {t('booking.navigate')}
          </Link>
        </>
      )}

      {/* -------------------------------------------------- payment */}
      {isUnpaid && <EscrowPaymentPanel booking={booking} onPaid={load} />}

      {isUnpaid && (
        <Card>
          <CardBody>
            <PromoCodeField booking={booking} onApplied={load} />
          </CardBody>
        </Card>
      )}

      {booking.pricing?.totalPoisha > 0 && (
        <Card>
          <CardHeader title={t('booking.fareTitle')} subtitle={t('booking.fareSub')} />
          <CardBody>
            <FareBreakdown
              breakdown={{
                ...booking.pricing,
                vatRate: 0.15,
                durationMinutes: minutes,
                estimatedKwh: booking.pricing.estimatedKwh,
              }}
              showPeriods={false}
            />
          </CardBody>
        </Card>
      )}

      <MeteredBillingCard booking={booking} onPaid={refresh} />

      {/* --------------------------------------------- after the session */}
      {isFinished && (
        <Card>
          <CardHeader title={t('booking.invoiceTitle')} subtitle={t('booking.invoiceSub')} />
          <CardBody className="flex flex-wrap items-center gap-3">
            <DownloadInvoiceButton bookingId={booking._id} />
            <Link href={`/bookings/${booking._id}/invoice`} className={buttonStyles({ variant: 'outline' })}>
              {t('booking.viewInvoice')}
            </Link>
            {!booking.reviewId && (
              <Link href={`/review/${booking._id}`} className={buttonStyles({ variant: 'ghost' })}>
                {t('booking.review')}
              </Link>
            )}
          </CardBody>
        </Card>
      )}

      {booking.status !== BOOKING_STATUS.PENDING_PAYMENT && (
        <ChatDrawer bookingId={booking._id} counterpartyName={booking.hostId?.businessName || booking.hostId?.name} />
      )}

      {isUnpaid && (
        <Button variant="ghost" onClick={cancel} isLoading={busy} className="self-start">
          {t('booking.cancel')}
        </Button>
      )}
    </main>
  );
}

export default function BookingDetailPage() {
  return (
    <ProtectedRoute>
      <BookingScreen />
    </ProtectedRoute>
  );
}

