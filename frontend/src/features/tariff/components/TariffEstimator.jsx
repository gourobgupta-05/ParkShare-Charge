'use client';
/**
 * TARIFF ESTIMATOR — OWNER: Gourob Gupta [GG]
 * Live fare preview for the window the driver has selected, before any
 * booking exists. Debounced so dragging across the slot grid doesn't spam
 * the API.
 */
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/Spinner';
import Alert from '@/components/ui/Alert';
import FareBreakdown from './FareBreakdown';
import { estimate } from '../api/tariff.api';
import { useLanguage } from '@/i18n/LanguageProvider';

export default function TariffEstimator({ propertyId, selection, promoDiscountPoisha = 0 }) {
  const { t } = useLanguage();
  const [breakdown, setBreakdown] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!propertyId || !selection?.startAt || !selection?.endAt) {
      setBreakdown(null);
      return undefined;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    const timer = setTimeout(() => {
      estimate({
        propertyId,
        startAt: selection.startAt,
        endAt: selection.endAt,
        promoDiscountPoisha,
      })
        .then((data) => !cancelled && setBreakdown(data))
        .catch((err) => {
          if (cancelled) return;
          setError(err.message);
          setBreakdown(null);
        })
        .finally(() => !cancelled && setIsLoading(false));
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      setIsLoading(false);
    };
  }, [propertyId, selection?.startAt, selection?.endAt, promoDiscountPoisha]);

  if (!selection) return null;

  return (
    <div className="rounded-lg border border-line bg-surface-raised p-5 shadow-1">
      <h3 className="font-display text-h2 text-ink">{t('fare.estimated')}</h3>
      <p className="mt-0.5 text-caption text-ink-muted">
        {t('fare.estimatedSub')}
      </p>

      {error && <Alert tone="danger" className="mt-3">{error}</Alert>}

      {isLoading && !breakdown && (
        <div className="mt-4 flex flex-col gap-2" aria-busy="true">
          <span className="sr-only">{t('fare.working')}</span>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-6 w-1/2" />
        </div>
      )}

      {breakdown && (
        <div className={isLoading ? 'mt-3 opacity-60 transition-opacity duration-fast' : 'mt-3'}>
          <FareBreakdown breakdown={breakdown} />
        </div>
      )}
    </div>
  );
}
