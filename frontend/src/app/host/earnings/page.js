'use client';
/**
 * HOST EARNINGS — OWNER: S. Moontaha Rahman [SMR]
 */
import { useCallback, useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { SkeletonList } from '@/components/ui/Spinner';
import Alert from '@/components/ui/Alert';
import Card, { CardHeader, CardBody } from '@/components/ui/Card';
import EarningsSummary from '@/features/payout/components/EarningsSummary';
import PayoutHistory from '@/features/payout/components/PayoutHistory';
import LedgerTable from '@/features/payout/components/LedgerTable';
import WithdrawPanel from '@/features/payout/components/WithdrawPanel';
import { getEarnings, getLedger } from '@/features/payout/api/payout.api';
import PageHeader from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n/LanguageProvider';

function EarningsScreen() {
  const { t } = useLanguage();
  const [earnings, setEarnings] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    Promise.all([getEarnings(), getLedger()])
      .then(([e, l]) => {
        setEarnings(e);
        setLedger(l);
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(load, [load]);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('host.earn.title')}
        description={t('host.earn.desc')}
      />

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <SkeletonList label={t('host.earn.loading')} />
      ) : (
        <>
          <EarningsSummary earnings={earnings} />
          <WithdrawPanel earnings={earnings} onWithdrawn={load} />

          <Card>
            <CardHeader title={t('host.earn.payouts')} />
            <CardBody>
              <PayoutHistory batches={earnings?.recentBatches || []} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('host.earn.ledger')} subtitle={t('host.earn.ledgerSub')} />
            <CardBody>
              <LedgerTable entries={ledger?.items || []} />
            </CardBody>
          </Card>
        </>
      )}
    </main>
  );
}

export default function HostEarningsPage() {
  return (
    <ProtectedRoute roles={[ROLES.HOST, ROLES.ADMIN]}>
      <EarningsScreen />
    </ProtectedRoute>
  );
}
