'use client';
/** 🔒 Profile & access management — Common Feature 2. Every role uses this. */
import { Fragment, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Alert from '@/components/ui/Alert';
import Card, { CardHeader, CardBody } from '@/components/ui/Card';
import { ROLES } from '@/lib/constants';
import PageHeader from '@/components/ui/PageHeader';
import usePushToken from '@/features/penalty/hooks/usePushToken';
import PushStatus from '@/features/notifications/components/PushStatus';
import { useLanguage } from '@/i18n/LanguageProvider';

function ProfileScreen() {
  const { t } = useLanguage();
  const { user, setUser, logout } = useAuth();
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [prefs, setPrefs] = useState(user.notificationPrefs);
  const push = usePushToken();
  const [payment, setPayment] = useState({
    preferredPaymentMethod: user.preferredPaymentMethod || 'WALLET',
    payoutType: user.payoutChannel?.type || '',
    accountRef: '',
  });
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);

  const flash = (text) => { setMessage(text); setError(null); setTimeout(() => setMessage(null), 3000); };

  async function saveProfile(e) {
    e.preventDefault(); setBusy('profile'); setError(null);
    try {
      const data = await api.patch('/profile', profile);
      setUser(data.user); flash(t('profile.updated'));
    } catch (err) { setError(err.message); } finally { setBusy(null); }
  }

  async function savePassword(e) {
    e.preventDefault(); setBusy('password'); setError(null);
    try {
      await api.patch('/profile/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' }); flash(t('profile.changed'));
    } catch (err) { setError(err.message); } finally { setBusy(null); }
  }

  async function savePayment() {
    setBusy('payment'); setError(null);
    try {
      // Preferred method lives on preferences; payout channel on the profile.
      const prefsData = await api.patch('/profile/preferences', {
        preferredPaymentMethod: payment.preferredPaymentMethod,
      });
      let latest = prefsData.user;

      if (user.role === ROLES.HOST && payment.payoutType) {
        const profileData = await api.patch('/profile', {
          payoutChannel: { type: payment.payoutType, accountRef: payment.accountRef },
        });
        latest = profileData.user;
      }

      setUser(latest);
      setPayment((p) => ({ ...p, accountRef: '' }));
      flash(t('profile.paySaved'));
    } catch (err) {
      setError(err.details ? Object.values(err.details)[0] : err.message);
    } finally { setBusy(null); }
  }

  async function savePrefs(next) {
    setPrefs(next);
    try {
      const data = await api.patch('/profile/preferences', { notificationPrefs: next });
      setUser(data.user);
    } catch (err) { setError(err.message); }
  }

  // Push is per browser: turning it on asks permission and registers this
  // device; turning it off removes this device's token from the account.
  async function togglePush(on) {
    await savePrefs({ ...prefs, push: on });
    if (on && push.isConfigured) await push.register();
    if (!on) await push.unregister();
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title={t('profile.title')}
        description={t('profile.signedIn', { email: user.email, role: t(`roles.account.${user.role}`, user.role) })}
        actions={<Button variant="outline" size="sm" onClick={logout}>Sign out</Button>}
      />

      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <div className="flex flex-col gap-6">
      <Card>
        <CardHeader title={t('profile.details')} />
        <CardBody>
          <form onSubmit={saveProfile} className="flex flex-col gap-4">
            <Input id="profile-name" label={t('fields.fullName')} value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} />
            <Input id="profile-phone" label={t('fields.phone')} value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} />
            <Button type="submit" isLoading={busy === 'profile'} className="self-start">{t('common.save')}</Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={t('profile.password')} />
        <CardBody>
          <form onSubmit={savePassword} className="flex flex-col gap-4">
            <Input id="current-password" label={t('profile.current')} type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))} required />
            <Input id="new-password" label={t('profile.new')} type="password" autoComplete="new-password" value={passwords.newPassword} onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))} hint={t('fields.passwordHint')} required />
            <Button type="submit" isLoading={busy === 'password'} className="self-start">{t('profile.change')}</Button>
          </form>
        </CardBody>
      </Card>

      </div>

      <div className="flex flex-col gap-6">
      <Card>
        <CardHeader
          title={t('profile.payment')}
          subtitle={
            user.role === ROLES.HOST
              ? t('profile.payHost')
              : t('profile.payDriver')
          }
        />
        <CardBody className="flex flex-col gap-4">
          <Select
            id="preferred-payment"
            label={t('profile.preferred')}
            value={payment.preferredPaymentMethod}
            onChange={(e) => setPayment((p) => ({ ...p, preferredPaymentMethod: e.target.value }))}
            options={[
              { value: 'WALLET', label: t('profile.walletOpt') },
              { value: 'SSLCZ_SANDBOX', label: t('profile.cardOpt') },
              { value: 'BKASH_SANDBOX', label: 'bKash' },
            ]}
          />

          {user.role === ROLES.HOST && (
            <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
              <Select
                id="payout-method"
                label={t('profile.payout')}
                value={payment.payoutType}
                onChange={(e) => setPayment((p) => ({ ...p, payoutType: e.target.value }))}
                options={[
                  { value: '', label: t('profile.notSet') },
                  { value: 'BKASH', label: 'bKash' },
                  { value: 'NAGAD', label: t('profile.nagad') },
                  { value: 'BANK', label: t('profile.bank') },
                ]}
              />
              <Input
                id="payout-account"
                label={t('profile.account')}
                value={payment.accountRef}
                onChange={(e) => setPayment((p) => ({ ...p, accountRef: e.target.value }))}
                placeholder={user.payoutChannel?.accountRef || '01XXXXXXXXX'}
                hint={t('profile.last4')}
              />
            </div>
          )}

          <Button onClick={savePayment} isLoading={busy === 'payment'} className="self-start">
            {t('profile.savePay')}
          </Button>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={t('profile.notif')} subtitle={t('profile.notifSub')} />
        <CardBody className="flex flex-col gap-3">
          {[
            { key: 'push', label: t('profile.push'), hint: t('profile.pushHint') },
            { key: 'sms', label: 'SMS', hint: t('profile.smsHint') },
            { key: 'email', label: 'Email', hint: t('profile.emailHint') },
          ].map((row) => (
            <Fragment key={row.key}>
            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border-1.5 border-line p-3 hover:border-line-strong">
              <span>
                <span className="block text-body text-ink">{row.label}</span>
                <span className="block text-caption text-ink-muted">{row.hint}</span>
              </span>
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 accent-brand-primary"
                checked={Boolean(prefs[row.key])}
                onChange={(e) =>
                  row.key === 'push'
                    ? togglePush(e.target.checked)
                    : savePrefs({ ...prefs, [row.key]: e.target.checked })
                }
                disabled={row.key === 'push' && push.isBusy}
              />
            </label>
            {row.key === 'push' && <PushStatus push={push} enabled={Boolean(prefs.push)} />}
            </Fragment>
          ))}
        </CardBody>
      </Card>
      </div>
      </div>
    </main>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileScreen />
    </ProtectedRoute>
  );
}
