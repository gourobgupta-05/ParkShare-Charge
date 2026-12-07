'use client';
/**
 * LEAVE A REVIEW — OWNER: Gourob Gupta [GG]
 */
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import Spinner from '@/components/ui/Spinner';
import PageHeader from '@/components/ui/PageHeader';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import ReviewForm from '@/features/reviews/components/ReviewForm';
import { getBooking } from '@/features/calendar/api/calendar.api';
import { useLanguage } from '@/i18n/LanguageProvider';

function ReviewScreen() {
  const { t } = useLanguage();
  const { bookingId } = useParams();
  const router = useRouter();
  const [booking, setBooking] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    getBooking(bookingId)
      .then(setBooking)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [bookingId]);

  if (isLoading) {
    return <main className="flex min-h-[60vh] items-center justify-center"><Spinner label={t('review.loading')} /></main>;
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        back={{ href: '/bookings', label: t('bookings.titleDriver') }}
        title={t('review.title')}
        description={t('review.desc')}
      />

      {error && <Alert tone="danger">{error}</Alert>}

      {done ? (
        <Alert tone="success">
          Thanks — your review is live and the host&apos;s rating has been updated.
          <div className="mt-3">
            <Button size="sm" onClick={() => router.push('/bookings')}>{t('nav2.backBookings')}</Button>
          </div>
        </Alert>
      ) : (
        booking && <ReviewForm booking={booking} onSubmitted={() => setDone(true)} />
      )}
    </main>
  );
}

export default function ReviewPage() {
  return (
    <ProtectedRoute roles={[ROLES.DRIVER]}>
      <ReviewScreen />
    </ProtectedRoute>
  );
}
