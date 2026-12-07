'use client';
/**
 * HOST SPACES — OWNER: S. Moontaha Rahman [SMR]
 * Provisioning and publishing.
 */
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES, VERIFICATION_STATUS, PROPERTY_TYPE } from '@/lib/constants';
import { SkeletonCard } from '@/components/ui/Spinner';
import PageHeader from '@/components/ui/PageHeader';
import Icon from '@/components/ui/Icon';
import BayTile from '@/components/space/BayTile';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Money from '@/components/ui/Money';
import EmptyState from '@/components/ui/EmptyState';
import { cn } from '@/lib/formatters';
import SpaceProvisionForm from '@/features/host-verification/components/SpaceProvisionForm';
import { listMySpaces, setPublished, getMine, setBackupPower } from '@/features/host-verification/api/hostVerification.api';
import { useLanguage } from '@/i18n/LanguageProvider';

function SpacesScreen() {
  const { t } = useLanguage();
  const [spaces, setSpaces] = useState([]);
  const [verification, setVerification] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    Promise.all([listMySpaces(), getMine()])
      .then(([spaceData, verificationData]) => {
        setSpaces(spaceData.items || []);
        setVerification(verificationData);
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(load, [load]);

  async function togglePublish(space) {
    setBusyId(String(space._id));
    setError(null);
    try {
      await setPublished(space._id, !space.isPublished);
      load();
    } catch (err) {
      setError(err.details ? Object.values(err.details)[0] : err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleBackup(space) {
    setBusyId(`backup-${space._id}`);
    setError(null);
    try {
      await setBackupPower(space._id, !space.backupPower, space.backupType || 'IPS');
      load();
    } catch (err) {
      setError(err.details ? Object.values(err.details)[0] : err.message);
    } finally {
      setBusyId(null);
    }
  }

  const isApproved = verification?.accountStatus === VERIFICATION_STATUS.APPROVED;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader title={t('host.spaces.title')} description={t('host.spaces.desc')} />

      {!isApproved && !isLoading && (
        <Alert tone="warning" title={t('host.spaces.notVerified')}>
          Spaces can’t be published until your documents are approved.{' '}
          <Link href="/host/verification" className="font-medium underline">
            {t('host.spaces.finish')}
          </Link>
        </Alert>
      )}

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2" aria-busy="true">
          <span className="sr-only">Loading your spaces</span>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
        </div>
      ) : (
        <>
          {spaces.length ? (
            <ul className="grid gap-4 sm:grid-cols-2">
              {spaces.map((s) => {
                const isMall = s.propertyType === PROPERTY_TYPE.MALL;
                return (
                  <li key={s._id} className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface-raised shadow-1">
                    <div className="relative h-28">
                      <BayTile isMall={isMall} hasCharger={s.hasCharger} />
                      <span
                        className={cn(
                          'absolute right-3 top-3 rounded-full px-2.5 py-1 text-caption font-medium',
                          s.isPublished ? 'bg-brand-primary text-white' : 'border-1.5 border-dashed border-ink-muted bg-surface-raised text-ink-muted'
                        )}
                      >
                        {s.isPublished ? t('host.spaces.live') : t('host.spaces.draft')}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="min-w-0">
                        <p className="font-display text-h2 leading-tight text-ink">{s.title}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-caption text-ink-muted">
                          <Icon name="pin" className="h-3.5 w-3.5" />
                          {[s.address?.area, s.address?.city].filter(Boolean).join(', ')}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-surface-sunken px-2.5 py-1 text-caption text-ink">
                          <Money poisha={s.pricePerHourPoisha} /> {t('common.perHour')}
                        </span>
                        {s.hasCharger && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary-subtle px-2.5 py-1 text-caption font-medium text-ink-brand">
                            <Icon name="bolt" filled className="h-3.5 w-3.5" />
                            <span className="numeric">{s.chargerSpec?.kw ?? '—'} kW</span>
                          </span>
                        )}
                        <button
                          type="button"
                          aria-pressed={Boolean(s.backupPower)}
                          disabled={busyId === `backup-${s._id}`}
                          onClick={() => toggleBackup(s)}
                          className={
                            s.backupPower
                              ? 'rounded-full bg-info-subtle px-2.5 py-1 text-caption font-medium text-info-fg disabled:opacity-60'
                              : 'rounded-full border border-line px-2.5 py-1 text-caption text-ink-muted hover:border-line-strong disabled:opacity-60'
                          }
                        >
                          {s.backupPower ? t('host.spaces.backupOn') : t('host.spaces.backupOff')}
                        </button>
                      </div>
                      {!s.hasAvailability && (
                        <p className="text-caption text-warning-fg">
                          {t('host.spaces.noCalendar')}{' '}
                          <Link href="/host/availability" className="font-medium underline">{t('host.spaces.openIt')}</Link>{' '}
                          {t('host.spaces.beforePublish')}
                        </p>
                      )}
                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
                        <Link href={`/space/${s._id}`} className="rounded text-caption font-medium text-ink-brand underline underline-offset-4">
                          {t('host.spaces.asDriver')}
                        </Link>
                        <Button
                          size="sm"
                          variant={s.isPublished ? 'ghost' : 'primary'}
                          isLoading={busyId === String(s._id)}
                          onClick={() => togglePublish(s)}
                        >
                          {s.isPublished ? t('host.spaces.unpublish') : t('host.spaces.publish')}
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title={t('host.spaces.none')} description={t('host.spaces.noneBody')} />
          )}

          <SpaceProvisionForm onCreated={load} />
        </>
      )}
    </main>
  );
}

export default function HostSpacesPage() {
  return (
    <ProtectedRoute roles={[ROLES.HOST, ROLES.ADMIN]}>
      <SpacesScreen />
    </ProtectedRoute>
  );
}
