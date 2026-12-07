'use client';
/**
 * INVOICE VIEW — OWNER: Gourob Gupta [GG]
 * Generates the invoice on first visit, then renders it.
 */
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import { Skeleton } from '@/components/ui/Spinner';
import PageHeader from '@/components/ui/PageHeader';
import Alert from '@/components/ui/Alert';
import InvoicePreview from '@/features/invoices/components/InvoicePreview';
import { generateInvoice, getInvoice } from '@/features/invoices/api/invoice.api';
import { useLanguage } from '@/i18n/LanguageProvider';

function InvoiceScreen() {
  const { t } = useLanguage();
  const { id: bookingId } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [energyBreakdown, setEnergyBreakdown] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // Idempotent: returns the existing invoice if one was already issued.
        const created = await generateInvoice(bookingId);
        const full = await getInvoice(created._id);
        if (cancelled) return;
        setInvoice(full.invoice);
        setEnergyBreakdown(full.energyBreakdown);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [bookingId]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader back={{ href: `/bookings/${bookingId}`, label: t('inv.back') }} title={t('inv.page')} />

      {isLoading && (
        <div className="flex flex-col gap-3" aria-busy="true">
          <span className="sr-only">{t('inv.preparing')}</span>
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      )}
      {error && <Alert tone="danger">{error}</Alert>}
      {invoice && <InvoicePreview invoice={invoice} energyBreakdown={energyBreakdown} />}
    </main>
  );
}

export default function InvoicePage() {
  return (
    <ProtectedRoute>
      <InvoiceScreen />
    </ProtectedRoute>
  );
}
