'use client';
/**
 * METERED BILLING CARD
 * Shows how the escrowed estimate was reconciled against the kWh the charger
 * actually delivered: refund, extra charge, or an amount still owed (with a
 * pay button for the driver). Reads booking.metering, written by the backend
 * metered-billing transaction when the charging session stops.
 */
import { useState } from 'react';
import Card, { CardHeader, CardBody } from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { formatMoney } from '@/lib/formatters';
import { ROLES } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/i18n/LanguageProvider';
import { payOutstandingEnergy } from '../api/tariff.api';

function Row({ label, value, strong = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className="text-body text-ink-muted">{label}</span>
      <span className={strong ? 'numeric text-body font-semibold text-ink' : 'numeric text-body text-ink'}>{value}</span>
    </div>
  );
}

export default function MeteredBillingCard({ booking, onPaid }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [paid, setPaid] = useState(false);

  const m = booking?.metering;
  if (!m || m.status !== 'FINALIZED') return null;

  const isDriver = user?.role === ROLES.DRIVER && String(user?._id) === String(booking.driverId?._id || booking.driverId);
  const kwh = (v) => t('metering.kwh', { kwh: Number(v || 0).toFixed(2) });

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      await payOutstandingEnergy(booking._id);
      setPaid(true);
      onPaid?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader title={t('metering.title')} subtitle={t('metering.subtitle')} />
      <CardBody className="flex flex-col gap-3">
        <div className="flex flex-col divide-y divide-line">
          <Row label={t('metering.estimatedKwh')} value={kwh(m.estimatedKwh)} />
          <Row label={t('metering.actualKwh')} value={kwh(m.actualKwh)} strong />
          <Row label={t('metering.held')} value={formatMoney(m.estimatedTotalPoisha)} />
          <Row label={t('metering.final')} value={formatMoney(m.finalTotalPoisha)} strong />
        </div>

        {m.refundedPoisha > 0 && (
          <Alert tone="success">{t('metering.refunded', { amount: formatMoney(m.refundedPoisha) })}</Alert>
        )}
        {m.extraChargedPoisha > 0 && (
          <Alert tone="info">{t('metering.extra', { amount: formatMoney(m.extraChargedPoisha) })}</Alert>
        )}
        {!m.refundedPoisha && !m.extraChargedPoisha && !m.outstandingPoisha && (
          <Alert tone="info">{t('metering.exact')}</Alert>
        )}

        {m.outstandingPoisha > 0 && !paid && (
          <Alert tone="warning" title={t('metering.owedTitle', { amount: formatMoney(m.outstandingPoisha) })}>
            {t('metering.owedBody')}
          </Alert>
        )}
        {paid && <Alert tone="success">{t('metering.paid')}</Alert>}
        {error && <Alert tone="danger">{error}</Alert>}

        {m.outstandingPoisha > 0 && !paid && isDriver && (
          <Button onClick={pay} isLoading={busy} className="self-start">
            {t('metering.pay', { amount: formatMoney(m.outstandingPoisha) })}
          </Button>
        )}
      </CardBody>
    </Card>
  );
}
