'use client';
/** 🔒 Sign-in — Common Feature 1. One form for every role. */
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth, HOME_BY_ROLE } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Alert from '@/components/ui/Alert';
import Spinner from '@/components/ui/Spinner';
import AuthLayout from '@/components/auth/AuthLayout';
import { useLanguage } from '@/i18n/LanguageProvider';

function LoginForm() {
  const { t } = useLanguage();
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await login(form.email, form.password);
      router.push(params.get('next') || HOME_BY_ROLE[user.role] || '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title={t('auth.login.title')}
      subtitle={t('auth.login.subtitle')}
      panelBn="আবার স্বাগতম"
      panelTitle={t('auth.login.panelTitle')}
      panelBody={t('auth.login.panelBody')}
      footer={
        <div className="flex flex-col gap-2">
          <span>{t('auth.login.newHere')}</span>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/register/driver" className="font-medium text-ink-brand underline underline-offset-4">
              {t('auth.login.createDriver')}
            </Link>
            <Link href="/register/host" className="font-medium text-ink-brand underline underline-offset-4">
              {t('auth.login.listSpace')}
            </Link>
          </div>
        </div>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5">
        {error && <Alert tone="danger">{error}</Alert>}
        <Input label={t('fields.email')} name="email" type="email" value={form.email} onChange={change} required autoComplete="email" />
        <Input label={t('fields.password')} name="password" type="password" value={form.password} onChange={change} required autoComplete="current-password" />
        <Button type="submit" size="lg" isLoading={busy} fullWidth className="mt-1">{t('auth.login.submit')}</Button>
      </form>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Spinner label="Loading sign-in" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}