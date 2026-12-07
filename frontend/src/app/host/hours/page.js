'use client';
/**
 * HOST OPENING HOURS — OWNER: Tamal Deb Nath [TDN]
 * Mall managers set the closing time that the guard enforces.
 */
import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { SkeletonList } from '@/components/ui/Spinner';
import Alert from '@/components/ui/Alert';
import EmptyState from '@/components/ui/EmptyState';
import OperatingHoursEditor from '@/features/mall-hours/components/OperatingHoursEditor';
import { getMyProperties } from '@/features/mall-hours/api/mallHours.api';
import PageHeader from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n/LanguageProvider';

function HoursScreen() {
  const { t } = useLanguage();
  const [properties, setProperties] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setIsLoading(true);
    getMyProperties()
      .then((d) => setProperties(d.items || []))
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  };

  useEffect(load, []);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('host.hours.title')}
        description={t('host.hours.desc')}
      />

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <SkeletonList label={t('host.loadingSpaces')} />
      ) : properties.length ? (
        properties.map((p) => <OperatingHoursEditor key={p._id} property={p} onSaved={load} />)
      ) : (
        <EmptyState
          title={t('host.noSpaces')}
          description={t('host.hours.noSpacesBody')}
        />
      )}
    </main>
  );
}

export default function HostHoursPage() {
  return (
    <ProtectedRoute roles={[ROLES.HOST, ROLES.ADMIN]}>
      <HoursScreen />
    </ProtectedRoute>
  );
}
