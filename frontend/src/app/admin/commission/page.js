'use client';
/**
 * ADMIN — COMMISSION & PAYOUTS — OWNER: S. Moontaha Rahman [SMR]
 */
import { useCallback, useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { SkeletonList } from '@/components/ui/Spinner';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Money from '@/components/ui/Money';
import Card, { CardHeader, CardBody } from '@/components/ui/Card';
import PayoutHistory from '@/features/payout/components/PayoutHistory';
import { getCommission, setCommission, listBatches } from '@/features/payout/api/payout.api';
import PageHeader from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n/LanguageProvider';

function CommissionScreen() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [batches, setBatches] = useState(null);
  const [percent, setPercent] = useState('12');
  const [isLoading, setIsLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    Promise.all([getCommission(), listBatches()])
      .then(([c, b]) => {
        setData(c);
        setBatches(b);
        setPercent(String((c.commissionRate * 100).toFixed(1)));
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(load, [load]);

  async function save() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await setCommission(Number(percent) / 100);
      setMessage(`Commission set to ${(result.commissionRate * 100).toFixed(1)}%`);
      load();
    } catch (err) {
      setError(err.details?.commissionRate || err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('admin.comm.title')}
        description={t('admin.comm.desc')}
      />

      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <SkeletonList label={t('admin.comm.loading')} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardBody>
                <p className="text-caption font-medium text-ink-muted">{t('admin.comm.earned')}</p>
                <p className="mt-1 font-display text-h1 text-ink-brand">
                  <Money poisha={data?.revenue?.commissionPoisha || 0} />
                </p>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <p className="text-caption font-medium text-ink-muted">{t('admin.comm.gross')}</p>
                <p className="mt-1 font-display text-h1 text-ink">
                  <Money poisha={data?.revenue?.grossPoisha || 0} />
                </p>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <p className="text-caption font-medium text-ink-muted">{t('admin.comm.settlements')}</p>
                <p className="numeric mt-1 font-display text-h1 text-ink">
                  {data?.revenue?.settlements || 0}
                </p>
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader title={t('admin.comm.platform')} subtitle={t('admin.comm.platformSub')} />
            <CardBody className="flex flex-wrap items-end gap-3">
              <Input
                label={t('admin.comm.rate')}
                type="number"
                step="0.5"
                min="0"
                max="50"
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
                className="max-w-[140px]"
              />
              <Button onClick={save} isLoading={busy}>Save</Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('admin.comm.all')} subtitle={t('admin.comm.allSub')} />
            <CardBody>
              <PayoutHistory batches={batches?.items || []} />
            </CardBody>
          </Card>
        </>
      )}
    </main>
  );
}

export default function AdminCommissionPage() {
  return (
    <ProtectedRoute roles={[ROLES.ADMIN]}>
      <CommissionScreen />
    </ProtectedRoute>
  );
}
