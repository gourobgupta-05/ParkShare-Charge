'use client';
/**
 * INTERVAL PICKER — OWNER: Gourob Gupta [GG]
 * Confirms the selected window and creates the booking. On a slot collision it
 * says so plainly and reloads the grid, because the honest failure here is
 * "someone beat you to it", not a generic error.
 */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ERROR_CODES, PLATFORM } from '@/lib/constants';
import Button from '@/components/ui/Button';
import Alert from '@/components/ui/Alert';
import { createBooking } from '../api/calendar.api';
import { useLanguage, formatDurationT } from '@/i18n/LanguageProvider';

export default function IntervalPicker({ propertyId, selection, onClear, onConflict, mallHoursBlocked }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (!selection) {
    return (
      <div className="rounded-lg border-2 border-dashed border-line bg-surface-raised p-5">
        <p className="font-display text-h2 text-ink">{t('picker.title')}</p>
        <p className="mt-1 text-body text-ink-muted">{t('picker.empty')}</p>
      </div>
    );
  }

  async function book() {
    setBusy(true);
    setError(null);
    try {
      const data = await createBooking({
        propertyId,
        startAt: selection.startAt,
        endAt: selection.endAt,
      });
      router.push(`/bookings/${data.booking._id}`);
    } catch (err) {
      setError(err.message);
      if (err.code === ERROR_CODES.SLOT_ALREADY_BOOKED) onConflict?.();
    } finally {
      setBusy(false);
    }
  }

  const tooShort = !selection.meetsMinimum;

  return (
    <div className="flex animate-rise-in flex-col gap-4 rounded-lg border-2 border-brand-primary bg-surface-raised p-5 shadow-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-caption font-medium text-ink-muted">{t('picker.title')}</p>
          <p className="mt-1 font-display text-display text-ink">
            {t('picker.range', { start: selection.startLabel, end: selection.endLabel })}
          </p>
          <p className="text-caption text-ink-muted">
            {t(selection.slotCount === 1 ? 'picker.slotOne' : 'picker.slots', {
              duration: formatDurationT(selection.minutes, t),
              count: selection.slotCount,
            })}
          </p>
        </div>
        <button type="button" onClick={onClear} className="rounded text-caption font-medium text-ink-muted underline underline-offset-4 hover:text-ink">
          {t('picker.clear')}
        </button>
      </div>

      {error && <Alert tone="danger">{error}</Alert>}

      {tooShort && (
        <Alert tone="warning">
          {t('picker.tooShort', { min: PLATFORM.MIN_BOOKING_MINUTES })}
        </Alert>
      )}

      <Button
        onClick={book}
        isLoading={busy}
        disabled={tooShort || mallHoursBlocked}
        fullWidth
        size="lg"
      >
        {t('picker.hold')}
      </Button>

      <p className="text-caption text-ink-subtle">
        {t('picker.holdNote')}
      </p>
    </div>
  );
}
