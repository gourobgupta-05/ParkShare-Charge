'use client';
/**
 * ADMIN — PROMO CODES — OWNER: Maidul Islam [MI]
 */
import { useCallback, useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { SkeletonList } from '@/components/ui/Spinner';
import Alert from '@/components/ui/Alert';
import PromoAdminTable from '@/features/promo/components/PromoAdminTable';
import { listAllCodes } from '@/features/promo/api/promo.api';
import PageHeader from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n/LanguageProvider';

function PromoAdminScreen() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    listAllCodes()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(load, [load]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('admin.promo.title')}
        description={t('admin.promo.desc')}
      />

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <SkeletonList label={t('admin.promo.loading')} />
      ) : (
        <PromoAdminTable codes={data?.items || []} onChanged={load} />
      )}
    </main>
  );
}

export default function AdminPromosPage() {
  return (
    <ProtectedRoute roles={[ROLES.ADMIN]}>
      <PromoAdminScreen />
    </ProtectedRoute>
  );
}
