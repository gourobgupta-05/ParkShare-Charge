'use client';
/** 🔒 Driver signup — personal info + EV specs (Common Feature 1). */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { CONNECTOR_TYPE } from '@/lib/constants';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Alert from '@/components/ui/Alert';
import FormSection from '@/components/ui/FormSection';
import AuthLayout from '@/components/auth/AuthLayout';
import { useLanguage } from '@/i18n/LanguageProvider';

const CONNECTOR_OPTIONS = [
  { value: '', label: 'Select connector', key: 'fields.selectConnector' },
  ...Object.values(CONNECTOR_TYPE).map((v) => ({ value: v, label: v.replace(/_/g, ' ') })),
];

export default function RegisterDriverPage() {
  const { t } = useLanguage();
  const { registerDriver } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '',
    make: '', model: '', batteryKwh: '', connectorType: '', plateNumber: '',
  });
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(null); setFieldErrors({});
    try {
      await registerDriver({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        ev: {
          make: form.make || null,
          model: form.model || null,
          batteryKwh: form.batteryKwh ? Number(form.batteryKwh) : null,
          connectorType: form.connectorType || null,
          plateNumber: form.plateNumber || null,
        },
      });
      router.push('/search');
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.details || {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      wide
      title={t('auth.driver.title')}
      subtitle={t('auth.driver.subtitle')}
      panelBn="চালকদের জন্য"
      panelTitle={t('auth.driver.panelTitle')}
      panelBody={t('auth.driver.panelBody')}
      footer={
        <>
          {t('auth.driver.footerLead')}{' '}
          <Link href="/register/host" className="font-medium text-ink-brand underline underline-offset-4">{t('auth.driver.asHost')}</Link>
          <span className="mx-2">{t('auth.or')}</span>
          <Link href="/login" className="font-medium text-ink-brand underline underline-offset-4">{t('auth.driver.signIn')}</Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-8">
        {error && <Alert tone="danger">{error}</Alert>}

        <FormSection step={1} title={t('auth.driver.s1t')} description={t('auth.driver.s1d')}>
          <Input label={t('fields.fullName')} name="name" value={form.name} onChange={change} error={fieldErrors.name} required autoComplete="name" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t('fields.email')} name="email" type="email" value={form.email} onChange={change} error={fieldErrors.email} required autoComplete="email" />
            <Input label={t('fields.phone')} name="phone" value={form.phone} onChange={change} error={fieldErrors.phone} placeholder="01XXXXXXXXX" required autoComplete="tel" />
          </div>
          <Input label={t('fields.password')} name="password" type="password" value={form.password} onChange={change} error={fieldErrors.password} hint={t('fields.passwordHint')} required autoComplete="new-password" />
        </FormSection>

        <FormSection step={2} title={t('auth.driver.s2t')} description={t('auth.driver.s2d')}>
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('fields.make')} name="make" value={form.make} onChange={change} placeholder="Tesla" />
            <Input label={t('fields.model')} name="model" value={form.model} onChange={change} placeholder="Model 3" />
            <Input label={t('fields.battery')} name="batteryKwh" type="number" value={form.batteryKwh} onChange={change} placeholder="60" />
            <Select label={t('fields.connector')} name="connectorType" value={form.connectorType} onChange={change} options={CONNECTOR_OPTIONS.map((o) => (o.key ? { ...o, label: t(o.key) } : o))} />
          </div>
          <Input label={t('fields.plate')} name="plateNumber" value={form.plateNumber} onChange={change} hint={t('fields.plateHint')} />
        </FormSection>

        <Button type="submit" size="lg" isLoading={busy} fullWidth>{t('auth.driver.submit')}</Button>
      </form>
    </AuthLayout>
  );
}
