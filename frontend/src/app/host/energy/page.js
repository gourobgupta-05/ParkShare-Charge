'use client';
/**
 * HOST ENERGY LOGS — OWNER: Maidul Islam [MI]
 */
import { useCallback, useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { SkeletonList } from '@/components/ui/Spinner';
import Alert from '@/components/ui/Alert';
import EnergyLogTable from '@/features/iot-grid/components/EnergyLogTable';
import { getHostEnergyLogs } from '@/features/iot-grid/api/iot.api';
import PageHeader from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n/LanguageProvider';

function EnergyScreen() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    getHostEnergyLogs()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(load, [load]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('host.energy.title')}
        description={t('host.energy.desc')}
      />

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <SkeletonList label={t('host.energy.loading')} />
      ) : (
        <EnergyLogTable sessions={data?.items || []} totals={data?.totals} />
      )}
    </main>
  );
}

export default function HostEnergyPage() {
  return (
    <ProtectedRoute roles={[ROLES.HOST, ROLES.ADMIN]}>
      <EnergyScreen />
    </ProtectedRoute>
  );
}
