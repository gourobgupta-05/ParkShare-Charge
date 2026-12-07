'use client';
/**
 * WALLET BALANCE CARD — OWNER: Tamal Deb Nath [TDN]
 */
import Card, { CardBody } from '@/components/ui/Card';
import Money from '@/components/ui/Money';
import Button from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Spinner';
import { useLanguage } from '@/i18n/LanguageProvider';

export default function WalletBalanceCard({ wallet, isLoading, onTopUp }) {
  const { t } = useLanguage();
  if (isLoading && !wallet) {
    return (
      <Card inverse>
        <CardBody className="flex flex-col gap-3" aria-busy="true">
          <span className="sr-only">{t('wallet.card.loading')}</span>
          <Skeleton className="h-4 w-28 bg-ink-inverse/10" />
          <Skeleton className="h-12 w-56 bg-ink-inverse/10" />
          <Skeleton className="h-10 w-32 rounded-full bg-ink-inverse/10" />
        </CardBody>
      </Card>
    );
  }

  const balance = wallet?.balancePoisha ?? 0;
  const held = wallet?.escrowPoisha ?? 0;
  const total = balance + held;
  const heldShare = total > 0 ? Math.round((held / total) * 100) : 0;

  return (
    <Card inverse>
      <CardBody className="flex flex-col gap-5 py-6">
        <div>
          <p className="text-caption font-medium text-ink-inverse/70">{t('wallet.card.available')}</p>
          <Money poisha={balance} className="mt-1 block text-figure font-medium text-ink-inverse" />
        </div>

        {held > 0 && (
          <div>
            {/* share of your money that is spendable vs locked in escrow */}
            <div className="flex h-2 overflow-hidden rounded-full bg-ink-inverse/10" aria-hidden="true">
              <span className="bg-brand-primary" style={{ width: `${100 - heldShare}%` }} />
              <span className="bg-brand-accent" style={{ width: `${heldShare}%` }} />
            </div>
            <div className="mt-2 flex flex-wrap justify-between gap-2 text-caption text-ink-inverse/75">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-brand-primary" aria-hidden="true" />
                {t('wallet.card.availableShort')} <Money poisha={balance} className="text-ink-inverse" />
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-brand-accent" aria-hidden="true" />
                {t('wallet.card.held')} <Money poisha={held} className="text-ink-inverse" />
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={onTopUp}>{t('wallet.card.add')}</Button>
          <span className="text-caption text-ink-inverse/60">Paid through the {wallet?.gateway || 'mock'} gateway</span>
        </div>
      </CardBody>
    </Card>
  );
}
