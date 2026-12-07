'use client';
/**
 * HOST PASS SCANNER — OWNER: S. Moontaha Rahman [SMR]
 */
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import PassScanner from '@/features/geofence/components/PassScanner';
import PageHeader from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n/LanguageProvider';

function ScanScreen() {
  const { t } = useLanguage();
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('host.scan.title')}
        description={t('host.scan.desc')}
      />
      <PassScanner />
    </main>
  );
}

export default function ScanPassPage() {
  return (
    <ProtectedRoute roles={[ROLES.HOST, ROLES.ADMIN]}>
      <ScanScreen />
    </ProtectedRoute>
  );
}
