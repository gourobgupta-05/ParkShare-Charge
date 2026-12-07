'use client';
/**
 * HOST CALENDAR — OWNER: Gourob Gupta [GG]
 */
import { useCallback, useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { SkeletonList } from '@/components/ui/Spinner';
import Alert from '@/components/ui/Alert';
import EmptyState from '@/components/ui/EmptyState';
import AvailabilityEditor from '@/features/calendar/components/AvailabilityEditor';
import { getMyCalendars } from '@/features/calendar/api/calendar.api';
import PageHeader from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n/LanguageProvider';

function AvailabilityScreen() {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    getMyCalendars()
      .then((d) => setItems(d.items || []))
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(load, [load]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('host.avail.title')}
        description={t('host.avail.desc')}
      />

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <SkeletonList label={t('host.loadingSpaces')} />
      ) : items.length ? (
        items.map((p) => <AvailabilityEditor key={p._id} property={p} onSaved={load} />)
      ) : (
        <EmptyState
          title={t('host.noSpaces')}
          description={t('host.avail.noSpacesBody')}
        />
      )}
    </main>
  );
}

export default function HostAvailabilityPage() {
  return (
    <ProtectedRoute roles={[ROLES.HOST, ROLES.ADMIN]}>
      <AvailabilityScreen />
    </ProtectedRoute>
  );
}
