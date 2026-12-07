'use client';
/**
 * AVAILABILITY CALENDAR — OWNER: Gourob Gupta [GG]
 * Day picker plus the slot grid. Slots the driver selects turn mint; booked
 * and past slots are visibly dead rather than merely disabled, so the reason
 * is readable without a tooltip.
 */
import { PLATFORM } from '@/lib/constants';
import { cn } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/Spinner';
import Alert from '@/components/ui/Alert';
import EmptyState from '@/components/ui/EmptyState';
import { dhakaToday } from '../hooks/useSlotAvailability';
import { useLanguage } from '@/i18n/LanguageProvider';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Next 14 Dhaka days as { value, weekday, dayNum }. */
function upcomingDays(count = 14) {
  const out = [];
  const base = new Date(Date.now() + 6 * 3600000);
  for (let i = 0; i < count; i += 1) {
    const d = new Date(base.getTime() + i * 86400000);
    out.push({
      value: d.toISOString().slice(0, 10),
      weekday: DAY_LABELS[d.getUTCDay()],
      dow: d.getUTCDay(),
      dayNum: d.getUTCDate(),
    });
  }
  return out;
}

export default function AvailabilityCalendar({
  date, onDateChange, day, isLoading, error, selectedIndexes = [], onToggleSlot,
}) {
  const { t } = useLanguage();
  const days = upcomingDays();

  return (
    <div className="flex flex-col gap-4">
      {/* date strip */}
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={t('calendar.chooseDate')}>
        {days.map((d) => {
          const active = d.value === date;
          return (
            <button
              key={d.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onDateChange(d.value)}
              className={cn(
                'flex min-w-[58px] shrink-0 flex-col items-center rounded-[0.875rem] border-1.5 px-2 py-2 transition-colors duration-fast',
                active
                  ? 'border-brand-primary bg-brand-primary text-white'
                  : 'border-line bg-surface text-ink-muted hover:border-line-strong'
              )}
            >
              <span className="text-caption">{t(`days.${d.dow}`, d.weekday)}</span>
              <span className={cn('font-display text-h2 font-bold', active ? 'text-white' : 'text-ink')}>{d.dayNum}</span>
            </button>
          );
        })}
      </div>

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6" aria-busy="true">
          <span className="sr-only">{t('calendar.loading')}</span>
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-10 rounded-[0.625rem]" />
          ))}
        </div>
      )}

      {!isLoading && day && !day.hasRules && (
        <EmptyState
          title={t('calendar.notOpenTitle')}
          description={t('calendar.notOpenBody')}
        />
      )}

      {!isLoading && day?.isBlackout && (
        <Alert tone="warning">{t('calendar.blocked')}</Alert>
      )}

      {!isLoading && day?.hasRules && !day.isBlackout && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-caption text-ink-muted">
              {t('calendar.free', { available: day.summary.available, total: day.summary.total, step: day.slotMinutes })}
            </p>
            <p className="text-caption text-ink-subtle">
              {t('calendar.minimum', { min: PLATFORM.MIN_BOOKING_MINUTES })}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {day.slots.map((slot, index) => {
              const isSelected = selectedIndexes.includes(index);
              return (
                <button
                  key={slot.startAt}
                  type="button"
                  disabled={!slot.isAvailable}
                  onClick={() => onToggleSlot(index)}
                  aria-pressed={isSelected}
                  title={slot.reason ? slot.reason.toLowerCase() : 'available'}
                  className={cn(
                    'numeric rounded-[0.625rem] border-1.5 px-2 py-2.5 text-caption transition-colors duration-fast',
                    isSelected && 'border-brand-primary bg-brand-primary text-white',
                    !isSelected && slot.isAvailable && 'border-line bg-surface text-ink hover:border-brand-primary',
                    !slot.isAvailable && slot.reason === 'BOOKED' && 'cursor-not-allowed border-line bg-surface-sunken text-ink-subtle line-through',
                    !slot.isAvailable && slot.reason !== 'BOOKED' && 'cursor-not-allowed border-line bg-surface-sunken text-ink-subtle'
                  )}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 text-caption text-ink-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm border border-line bg-surface" /> {t('calendar.legendFree')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-brand-primary" /> {t('calendar.legendSelected')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-surface-sunken" /> {t('calendar.legendTaken')}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
