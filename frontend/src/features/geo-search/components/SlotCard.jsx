'use client';
/**
 * SLOT CARD — OWNER: Tamal Deb Nath [TDN]
 * One search result. Shows the mall-hours notice inline so a driver sees the
 * closing-time constraint before they open the booking screen.
 */
import Link from 'next/link';
import { PROPERTY_TYPE } from '@/lib/constants';
import { formatDistance, cn } from '@/lib/formatters';
import Money from '@/components/ui/Money';
import Icon from '@/components/ui/Icon';
import { buttonStyles } from '@/components/ui/Button';
import MallHoursNotice from '@/features/mall-hours/components/MallHoursNotice';
import { useLanguage } from '@/i18n/LanguageProvider';

export default function SlotCard({ property, isSelected, onSelect }) {
  const { t } = useLanguage();
  const isMall = property.propertyType === PROPERTY_TYPE.MALL;

  return (
    <article
      onClick={() => onSelect?.(property)}
      className={cn(
        'relative cursor-pointer overflow-hidden rounded-lg border-2 bg-surface-raised p-4 pl-5 transition-colors duration-fast',
        isSelected ? 'border-brand-primary shadow-glow-charge' : 'border-line hover:border-line-strong'
      )}
    >
      {/* category stripe down the left edge, like a painted bay line */}
      <span aria-hidden="true" className={cn('absolute inset-y-0 left-0 w-1.5', isMall ? 'bg-property-mall' : 'bg-property-residential')} />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-caption font-medium text-ink-muted">{isMall ? t('common.mall') : t('common.residential')}</p>
          <h3 className="mt-0.5 font-display text-h2 leading-tight text-ink">{property.title}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-caption text-ink-muted">
            <Icon name="pin" className="h-3.5 w-3.5" />
            <span className="truncate">{property.address?.area || property.address?.line1 || t('search.locationUnknown')}</span>
            {Number.isFinite(property.distanceMeters) && (
              <>
                <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-line-strong" />
                <span className="shrink-0">
                  {t('common.away', { distance: formatDistance(property.distanceMeters) })}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <Money poisha={property.pricePerHourPoisha} className="text-h2 font-medium text-ink" />
          <span className="block text-caption text-ink-muted">{t('common.perHour')}</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {property.hasCharger ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary-subtle px-2.5 py-1 text-caption font-medium text-ink-brand">
            <Icon name="bolt" filled className="h-3.5 w-3.5" />
            <span className="numeric">{property.chargerSpec?.kw ?? '—'} kW</span>
            {property.chargerSpec?.connectorType && <span>{property.chargerSpec.connectorType.replace(/_/g, ' ')}</span>}
          </span>
        ) : (
          <span className="rounded-full bg-surface-sunken px-2.5 py-1 text-caption text-ink-muted">{t('search.parkingOnly')}</span>
        )}

        {property.backupPower && (
          <span className="rounded-full bg-info-subtle px-2.5 py-1 text-caption font-medium text-info-fg">
            {t(property.backupType === 'GENERATOR' ? 'space.backupGenerator' : 'space.backupIps')}
          </span>
        )}

        {property.avgRating > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-accent-subtle px-2.5 py-1 text-caption font-medium text-ink-accent">
            <Icon name="star" filled className="h-3.5 w-3.5" />
            <span className="numeric">{property.avgRating.toFixed(1)}</span>
            <span className="text-ink-muted">({property.ratingCount})</span>
          </span>
        )}

        {(property.amenities || []).slice(0, 2).map((a) => (
          <span key={a} className="rounded-full bg-surface-sunken px-2.5 py-1 text-caption capitalize text-ink-muted">
            {t(`amenities.${a}`, a.replace(/_/g, ' ').toLowerCase())}
          </span>
        ))}
      </div>

      <MallHoursNotice property={property} className="mt-3" />

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-caption text-ink-muted">
          {property.totalSlots > 1 ? t('search.bays', { count: property.totalSlots }) : t('search.singleSpace')}
        </span>
        <Link
          href={`/space/${property._id}`}
          onClick={(e) => e.stopPropagation()}
          className={buttonStyles({ size: 'sm' })}
        >
          {t('search.viewAndBook')}
        </Link>
      </div>
    </article>
  );
}
