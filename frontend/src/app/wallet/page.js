'use client';
/**
 * WALLET — OWNER: Tamal Deb Nath [TDN]
 * Balance, top-up, escrow holds and the ledger of recent movements.
 */
import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Card, { CardHeader, CardBody } from '@/components/ui/Card';
import Money from '@/components/ui/Money';
import Alert from '@/components/ui/Alert';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import Link from 'next/link';
import { formatDateTime, cn } from '@/lib/formatters';
import useWallet from '@/features/escrow/hooks/useWallet';
import WalletBalanceCard from '@/features/escrow/components/WalletBalanceCard';
import TopUpModal from '@/features/escrow/components/TopUpModal';
import HoldStatusBadge from '@/features/escrow/components/HoldStatusBadge';
import { listMyHolds, confirmTopUp } from '@/features/escrow/api/escrow.api';
import { useLanguage } from '@/i18n/LanguageProvider';

// What each ledger movement means for the person reading their wallet.
const ENTRY = {
  TOPUP: { label: 'Money added', sign: '+' },
  ESCROW_HOLD: { label: 'Paid into escrow', sign: '−' },
  ESCROW_RELEASE: { label: 'Released to the host', sign: '' },
  REFUND: { label: 'Refund', sign: '+' },
  PENALTY_DEBIT: { label: 'Late checkout fee', sign: '−' },
  HOST_CREDIT: { label: 'Earnings from a session', sign: '+' },
  PLATFORM_COMMISSION: { label: 'Platform commission', sign: '−' },
  PAYOUT: { label: 'Payout to your account', sign: '−' },
};

function WalletScreen() {
  const { t } = useLanguage();
  const { wallet, isLoading, error, refresh, topUp } = useWallet();
  const [showTopUp, setShowTopUp] = useState(false);
  const [holds, setHolds] = useState([]);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    listMyHolds().then((d) => setHolds(d.items || [])).catch(() => setHolds([]));
  }, [wallet?.balancePoisha]);

  // Handles the return leg from a hosted gateway (?mockToken= or ?val_id=).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('mockToken') || params.get('val_id');
    if (!token) return;

    confirmTopUp({
      token,
      amountPoisha: Number(params.get('amount')) || undefined,
      val_id: params.get('val_id') || undefined,
    })
      .then((data) => {
        // Store the key, not the text, so the notice follows the language switch
        // without re-running this payment confirmation.
        setNotice(data.alreadyProcessed ? 'wallet.already' : 'wallet.received');
        refresh();
      })
      .catch((err) => setNotice(err.message))
      .finally(() => window.history.replaceState({}, '', '/wallet'));
  }, [refresh]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader title={t('wallet.title')} description={t('wallet.desc')} />

      {notice && <Alert tone="info">{t(notice, notice)}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
        <div className="flex flex-col gap-6">
          <WalletBalanceCard wallet={wallet} isLoading={isLoading} onTopUp={() => setShowTopUp(true)} />

          <Card>
            <CardHeader title={t('wallet.holdsTitle')} subtitle={t('wallet.holdsSub')} />
            <CardBody className="py-2">
              {holds.length ? (
                <ul className="flex flex-col divide-y divide-line">
                  {holds.map((h) => (
                    <li key={h._id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
                      <div className="min-w-0">
                        <Link href={`/bookings/${h.bookingId}`} className="rounded font-medium text-ink underline-offset-4 hover:underline">
                          {t('wallet.bookingNo')} <span className="numeric">#{String(h.bookingId).slice(-6)}</span>
                        </Link>
                        <p className="text-caption text-ink-muted">{h.heldAt ? formatDateTime(h.heldAt) : '—'}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <Money poisha={h.amountPoisha} className="text-ink" />
                        <HoldStatusBadge status={h.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="py-3">
                  <EmptyState title={t('wallet.noHolds')} description={t('wallet.noHoldsBody')} />
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader title={t('wallet.activity')} subtitle={t('wallet.activitySub')} />
          <CardBody className="py-2">
            {wallet?.recentEntries?.length ? (
              <ul className="flex flex-col divide-y divide-line">
                {wallet.recentEntries.map((e) => {
                  const meta = ENTRY[e.type] || { label: e.type.replace(/_/g, ' ').toLowerCase(), sign: '' };
                  return (
                    <li key={e._id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{t(`wallet.entry.${e.type}`, meta.label)}</p>
                        <p className="text-caption text-ink-muted">{formatDateTime(e.createdAt)}</p>
                      </div>
                      <span className={cn('numeric shrink-0', meta.sign === '+' ? 'text-ink-brand' : 'text-ink')}>
                        {meta.sign}
                        <Money poisha={e.amountPoisha} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="py-3">
                <EmptyState title={t('wallet.nothing')} description={t('wallet.nothingBody')} />
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <TopUpModal open={showTopUp} onClose={() => setShowTopUp(false)} onTopUp={topUp} />
    </main>
  );
}

export default function WalletPage() {
  return (
    <ProtectedRoute>
      <WalletScreen />
    </ProtectedRoute>
  );
}
