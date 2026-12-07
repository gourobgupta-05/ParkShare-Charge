'use client';
/** 🔒 Host signup — property specs, Residential|Mall, location (Common Feature 1). */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { PROPERTY_TYPE, PLATFORM, ROLES } from '@/lib/constants';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Alert from '@/components/ui/Alert';
import FormSection from '@/components/ui/FormSection';
import AuthLayout from '@/components/auth/AuthLayout';
import { cn } from '@/lib/formatters';
import { useLanguage } from '@/i18n/LanguageProvider';

export default function RegisterHostPage() {
  const { t } = useLanguage();
  const { registerHost, user, logout } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '',
    propertyType: PROPERTY_TYPE.RESIDENTIAL, businessName: '',
    line1: '', area: '', city: 'Dhaka',
    latitude: PLATFORM.DHAKA_CENTER.lat,
    longitude: PLATFORM.DHAKA_CENTER.lng,
  });
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const isMall = form.propertyType === PROPERTY_TYPE.MALL;

  function useMyLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setForm((f) => ({ ...f, latitude: pos.coords.latitude, longitude: pos.coords.longitude })),
      () => setError('Could not read your location. Enter the coordinates manually.')
    );
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(null); setFieldErrors({});
    try {
      await registerHost({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        propertyType: form.propertyType,
        businessName: isMall ? form.businessName : null,
        address: { line1: form.line1, area: form.area, city: form.city },
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
      });
      router.push('/host/verification');
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.details || {});
    } finally {
      setBusy(false);
    }
  }

  // Driver accounts cannot become hosts (the API refuses host actions for them
  // too). Submitting this form while signed in would silently swap accounts.
  if (user?.role === ROLES.DRIVER) {
    return (
      <AuthLayout
        title={t('auth.host.title')}
        panelBn="হোস্টদের জন্য"
        panelTitle={t('auth.host.panelTitle')}
        panelBody={t('auth.host.panelBody')}
      >
        <div className="flex flex-col gap-4">
          <Alert tone="info" title={t('auth.host.driverBlockedTitle')}>
            {t('auth.host.driverBlockedBody')}
          </Alert>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => router.push('/search')}>{t('auth.host.driverBlockedBack')}</Button>
            <Button variant="outline" onClick={logout}>{t('auth.host.driverBlockedSignOut')}</Button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      wide
      title={t('auth.host.title')}
      subtitle={t('auth.host.subtitle')}
      panelBn="হোস্টদের জন্য"
      panelTitle={t('auth.host.panelTitle')}
      panelBody={t('auth.host.panelBody')}
      footer={
        <>
          {t('auth.host.footerLead')}{' '}
          <Link href="/register/driver" className="font-medium text-ink-brand underline underline-offset-4">{t('auth.host.asDriver')}</Link>
          <span className="mx-2">{t('auth.or')}</span>
          <Link href="/login" className="font-medium text-ink-brand underline underline-offset-4">{t('auth.driver.signIn')}</Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-8">
        {error && <Alert tone="danger">{error}</Alert>}

        {/* Category selection drives the whole host experience downstream */}
        <FormSection step={1} title={t('auth.host.s1t')} description={t('auth.host.s1d')}>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t('auth.host.typeGroup')}>
            {[
              { value: PROPERTY_TYPE.RESIDENTIAL, title: t('auth.host.resTitle'), sub: t('auth.host.resSub') },
              { value: PROPERTY_TYPE.MALL, title: t('auth.host.mallTitle'), sub: t('auth.host.mallSub') },
            ].map((opt) => {
              const selected = form.propertyType === opt.value;
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  key={opt.value}
                  onClick={() => setForm((f) => ({ ...f, propertyType: opt.value }))}
                  className={cn(
                    'flex items-start gap-3 rounded-lg border-2 p-4 text-left transition-colors duration-fast',
                    selected ? 'border-brand-primary bg-brand-primary-subtle' : 'border-line bg-surface-raised hover:border-line-strong'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2',
                      selected ? 'border-brand-primary' : 'border-line-strong'
                    )}
                  >
                    {selected && <span className="h-2.5 w-2.5 rounded-full bg-brand-primary" />}
                  </span>
                  <span>
                    <span className="block font-display text-h3 text-ink">{opt.title}</span>
                    <span className="mt-0.5 block text-caption text-ink-muted">{opt.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {isMall && (
            <Input label={t('fields.businessName')} name="businessName" value={form.businessName} onChange={change} placeholder={t('fields.businessNamePh')} />
          )}
        </FormSection>

        <FormSection step={2} title={t('auth.host.s2t')} description={t('auth.host.s2d')}>
          <Input label={t('fields.fullName')} name="name" value={form.name} onChange={change} error={fieldErrors.name} required autoComplete="name" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t('fields.email')} name="email" type="email" value={form.email} onChange={change} error={fieldErrors.email} required autoComplete="email" />
            <Input label={t('fields.phone')} name="phone" value={form.phone} onChange={change} error={fieldErrors.phone} placeholder="01XXXXXXXXX" required autoComplete="tel" />
          </div>
          <Input label={t('fields.password')} name="password" type="password" value={form.password} onChange={change} error={fieldErrors.password} hint={t('fields.passwordHint')} required autoComplete="new-password" />
        </FormSection>

        <FormSection step={3} title={t('auth.host.s3t')} description={t('auth.host.s3d')}>
          <Input label={t('fields.street')} name="line1" value={form.line1} onChange={change} required />
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('fields.area')} name="area" value={form.area} onChange={change} placeholder={t('fields.areaPh')} />
            <Input label={t('fields.city')} name="city" value={form.city} onChange={change} />
            <Input label={t('fields.latitude')} name="latitude" value={form.latitude} onChange={change} error={fieldErrors.latitude} />
            <Input label={t('fields.longitude')} name="longitude" value={form.longitude} onChange={change} error={fieldErrors.longitude} />
          </div>
          <div>
            <Button type="button" variant="outline" size="sm" onClick={useMyLocation}>
              {t('fields.useLocation')}
            </Button>
          </div>
        </FormSection>

        <Button type="submit" size="lg" isLoading={busy} fullWidth>{t('auth.host.submit')}</Button>
      </form>
    </AuthLayout>
  );
}
