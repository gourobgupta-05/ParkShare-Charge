'use client';
/**
 * ADMIN — HOST VERIFICATIONS — OWNER: S. Moontaha Rahman [SMR]
 */
import { useCallback, useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES, VERIFICATION_STATUS } from '@/lib/constants';
import { SkeletonList } from '@/components/ui/Spinner';
import Alert from '@/components/ui/Alert';
import AdminAuditTable from '@/features/host-verification/components/AdminAuditTable';
import { adminQueue } from '@/features/host-verification/api/hostVerification.api';
import PageHeader from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n/LanguageProvider';

const FILTERS = [
  { value: '', label: 'Awaiting review', key: 'admin.ver.awaiting' },
  { value: VERIFICATION_STATUS.APPROVED, label: 'Approved', key: 'admin.ver.approved' },
  { value: VERIFICATION_STATUS.REJECTED, label: 'Rejected', key: 'admin.ver.rejected' },
  { value: VERIFICATION_STATUS.DRAFT, label: 'Drafts', key: 'admin.ver.drafts' },
];

function QueueScreen() {
  const { t } = useLanguage();
  const [status, setStatus] = useState('');
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    setError(null);
    adminQueue(status ? { status } : {})
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [status]);

  useEffect(load, [load]);

  // After an approve/reject the card updates itself in place; refresh only the
  // filter counts here so the decided card stays visible with its new badge.
  const refreshCounts = useCallback(() => {
    adminQueue(status ? { status } : {})
      .then((fresh) => setData((prev) => (prev ? { ...prev, counts: fresh.counts } : fresh)))
      .catch(() => {});
  }, [status]);

  const awaiting = (data?.counts?.SUBMITTED || 0) + (data?.counts?.UNDER_REVIEW || 0);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('admin.ver.title')}
        description={t('admin.ver.desc')}
      />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value || 'queue'}
            type="button"
            onClick={() => setStatus(f.value)}
            className={`rounded-full border px-3 py-1.5 text-caption font-medium transition-colors duration-fast ${
              status === f.value
                ? 'border-brand-primary bg-brand-primary-subtle text-ink-brand'
                : 'border-line text-ink-muted hover:border-line-strong'
            }`}
          >
            {t(f.key, f.label)}
            {f.value && data?.counts?.[f.value] ? ` (${data.counts[f.value]})` : ''}
            {!f.value && awaiting ? ` (${awaiting})` : ''}
          </button>
        ))}
      </div>

      {error && <Alert tone="danger">{error}</Alert>}

      {isLoading ? (
        <SkeletonList label={t('admin.ver.loading')} />
      ) : (
        <AdminAuditTable submissions={data?.items || []} onChanged={refreshCounts} />
      )}
    </main>
  );
}

export default function AdminVerificationsPage() {
  return (
    <ProtectedRoute roles={[ROLES.ADMIN]}>
      <QueueScreen />
    </ProtectedRoute>
  );
}
