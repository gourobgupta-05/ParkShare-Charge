'use client';
/**
 * RESULT LIST — OWNER: Tamal Deb Nath [TDN]
 */
import SlotCard from './SlotCard';
import { SkeletonCard } from '@/components/ui/Spinner';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Alert from '@/components/ui/Alert';
import { useLanguage } from '@/i18n/LanguageProvider';

export default function ResultList({ results, summary, isLoading, error, selectedId, onSelect, onWiden }) {
  const { lang, t } = useLanguage();
  if (error) {
    return <Alert tone="danger" title={t('search.failed')}>{error}</Alert>;
  }

  if (isLoading && !results.length) {
    return (
      <div className="flex flex-col gap-3" aria-live="polite">
        <p className="sr-only">{t('search.finding')}</p>
        <SkeletonCard lines={3} />
        <SkeletonCard lines={3} />
      </div>
    );
  }

  if (!results.length) {
    return (
      <EmptyState
        title={t('search.emptyTitle')}
        description={t('search.emptyBody')}
        action={
          onWiden && (
            <Button variant="outline" size="sm" onClick={onWiden}>
              {t('search.widen')}
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {summary && (
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="font-display text-h2 text-ink">
            <span className="numeric">{summary.total}</span>
            {lang === 'bn' ? '' : ' '}
            {summary.total === 1 ? t('search.countOne') : t('search.countMany')}
          </p>
          <p className="text-caption text-ink-muted">
            {t('search.breakdown', { residential: summary.residential, mall: summary.mall, charger: summary.withCharger })}
          </p>
        </div>
      )}

      {results.map((property) => (
        <SlotCard
          key={property._id}
          property={property}
          isSelected={String(property._id) === String(selectedId)}
          onSelect={onSelect}
        />
      ))}

      {isLoading && <p className="py-2 text-center text-caption text-ink-subtle">Updating…</p>}
    </div>
  );
}
