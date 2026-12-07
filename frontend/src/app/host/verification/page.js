'use client';
/**
 * HOST VERIFICATION — OWNER: S. Moontaha Rahman [SMR]
 */
import ProtectedRoute from '@/components/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import VerificationWizard from '@/features/host-verification/components/VerificationWizard';
import PageHeader from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n/LanguageProvider';

function VerificationScreen() {
  const { t } = useLanguage();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('host.verify.title')}
        description={t('host.verify.desc')}
      />
      <VerificationWizard />
    </main>
  );
}

export default function HostVerificationPage() {
  return (
    <ProtectedRoute roles={[ROLES.HOST, ROLES.ADMIN]}>
      <VerificationScreen />
    </ProtectedRoute>
  );
}
