'use client';
/**
 * ADMIN — BERC TARIFFS — OWNER: Gourob Gupta [GG]
 */
import { useCallback, useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { SkeletonList } from '@/components/ui/Spinner';
import Alert from '@/components/ui/Alert';
import TariffAdminForm from '@/features/tariff/components/TariffAdminForm';
import { listRateSets } from '@/features/tariff/api/tariff.api';
import PageHeader from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n/LanguageProvider';

function TariffAdminScreen() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    listRateSets()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(load, [load]);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('admin.tariff.title')}
        description={t('admin.tariff.desc')}
      />

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <SkeletonList label={t('admin.tariff.loading')} />
      ) : (
        <TariffAdminForm active={data?.active} multiplier={data?.tariffMultiplier} onChanged={load} />
      )}
    </main>
  );
}

export default function AdminTariffsPage() {
  return (
    <ProtectedRoute roles={[ROLES.ADMIN]}>
      <TariffAdminScreen />
    </ProtectedRoute>
  );
}
