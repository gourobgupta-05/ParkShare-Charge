'use client';
/**
 * SPACE PROVISIONING — OWNER: S. Moontaha Rahman [SMR]
 * Creates a listing, then publishes it once the host is verified and their
 * calendar is open. Both gates are enforced server-side; this surfaces them.
 */
import { useState } from 'react';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import FormSection from '@/components/ui/FormSection';
import Alert from '@/components/ui/Alert';
import Card, { CardHeader, CardBody } from '@/components/ui/Card';
import { CONNECTOR_TYPE, PLATFORM } from '@/lib/constants';
import { provisionSpace } from '../api/hostVerification.api';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useAuth } from '@/context/AuthContext';
import { chargerKwRange, chargerKwError } from '../chargerKw';

const CONNECTORS = [
  { value: '', label: 'Select connector' },
  ...Object.values(CONNECTOR_TYPE).map((v) => ({ value: v, label: v.replace(/_/g, ' ') })),
];

const EMPTY = {
  title: '', description: '', line1: '', area: '', city: 'Dhaka',
  latitude: PLATFORM.DHAKA_CENTER.lat, longitude: PLATFORM.DHAKA_CENTER.lng,
  entranceLatitude: '', entranceLongitude: '', entranceInstructions: '',
  priceTaka: '80', totalSlots: '1',
  hasCharger: false, kw: '', connectorType: '', overheadTaka: '1.50',
  backupPower: false, backupType: 'IPS',
};

export default function SpaceProvisionForm({ onCreated }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const kwRange = chargerKwRange(user?.propertyType);
  const [form, setForm] = useState(EMPTY);
  const [kwError, setKwError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  function useMyLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setForm((f) => ({ ...f, latitude: pos.coords.latitude, longitude: pos.coords.longitude })),
      () => setError(t('spaceForm.noGps'))
    );
  }

  async function create() {
    setError(null);
    setMessage(null);
    const kwProblem = form.hasCharger ? chargerKwError(t, form.kw, user?.propertyType) : null;
    setKwError(kwProblem);
    if (kwProblem) return;
    setBusy(true);
    try {
      const property = await provisionSpace({
        title: form.title,
        description: form.description,
        address: { line1: form.line1, area: form.area, city: form.city },
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        ...(form.entranceLatitude && form.entranceLongitude
          ? {
              entranceLatitude: Number(form.entranceLatitude),
              entranceLongitude: Number(form.entranceLongitude),
              entranceInstructions: form.entranceInstructions,
            }
          : {}),
        pricePerHourPoisha: Math.round(Number(form.priceTaka) * 100),
        totalSlots: Number(form.totalSlots) || 1,
        hasCharger: form.hasCharger,
        chargerSpec: form.hasCharger
          ? {
              kw: Number(form.kw),
              connectorType: form.connectorType || null,
              overheadPoishaPerKwh: Math.round(Number(form.overheadTaka || 0) * 100),
            }
          : {},
        backupPower: form.backupPower,
        backupType: form.backupPower ? form.backupType : null,
      });
      setMessage(t('spaceForm.created', { title: property.title }));
      setForm(EMPTY);
      onCreated?.(property);
    } catch (err) {
      setError(err.details ? Object.values(err.details)[0] : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader title={t('spaceForm.title')} subtitle={t('spaceForm.sub')} />
      <CardBody className="flex flex-col gap-8">
        {message && (
          <Alert tone="success">
            {message}{' '}
            <Link href="/host/availability" className="font-medium underline">
              {t('spaceForm.openCal')}
            </Link>
          </Alert>
        )}
        {error && <Alert tone="danger">{error}</Alert>}

        <FormSection step={1} title={t('spaceForm.s1t')} description={t('spaceForm.s1d')}>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Input label={t('spaceForm.name')} name="title" value={form.title} onChange={change} placeholder={t('spaceForm.namePh')} />
            <Input label={t('spaceForm.price')} name="priceTaka" type="number" value={form.priceTaka} onChange={change} />
          </div>
        </FormSection>

        <FormSection step={2} title={t('spaceForm.s2t')} description={t('spaceForm.s2d')}>
          <Input label={t('fields.street')} name="line1" value={form.line1} onChange={change} />
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('fields.area')} name="area" value={form.area} onChange={change} placeholder={t('fields.areaPh')} />
            <Input label={t('fields.city')} name="city" value={form.city} onChange={change} />
            <Input label={t('fields.latitude')} name="latitude" value={form.latitude} onChange={change} />
            <Input label={t('fields.longitude')} name="longitude" value={form.longitude} onChange={change} />
          </div>
          <div>
            <Button type="button" variant="outline" size="sm" onClick={useMyLocation}>
              {t('fields.useLocation')}
            </Button>
          </div>
        </FormSection>

        <FormSection
          step={3}
          title={t('spaceForm.s3t')}
          description={t('spaceForm.s3d')}
        >
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('spaceForm.gateLat')} name="entranceLatitude" value={form.entranceLatitude} onChange={change} />
            <Input label={t('spaceForm.gateLng')} name="entranceLongitude" value={form.entranceLongitude} onChange={change} />
          </div>
          <Input
            label={t('spaceForm.note')}
            name="entranceInstructions"
            value={form.entranceInstructions}
            onChange={change}
            placeholder={t('spaceForm.notePh')}
          />
        </FormSection>

        <FormSection step={4} title={t('spaceForm.s4t')} description={t('spaceForm.s4d')}>
          <label className="flex cursor-pointer items-center gap-3 rounded-lg border-1.5 border-line bg-surface p-4 hover:border-line-strong">
            <input
              type="checkbox"
              className="h-5 w-5 accent-brand-primary"
              checked={form.hasCharger}
              onChange={(e) => setForm((f) => ({ ...f, hasCharger: e.target.checked }))}
            />
            <span className="text-body font-medium text-ink">{t('spaceForm.hasCharger')}</span>
          </label>

          {form.hasCharger && (
            <div className="grid animate-rise-in gap-4 sm:grid-cols-3">
              <Input
                label={t('spaceForm.kw')}
                name="kw"
                type="number"
                inputMode="decimal"
                min={kwRange.min}
                max={kwRange.max}
                step="0.1"
                value={form.kw}
                onChange={(e) => { change(e); setKwError(null); }}
                hint={t('spaceForm.kwHint', { min: kwRange.min, max: kwRange.max })}
                error={kwError}
              />
              <Select
                label={t('fields.connector')}
                name="connectorType"
                value={form.connectorType}
                onChange={change}
                options={CONNECTORS.map((o) => (o.value ? o : { ...o, label: t('spaceForm.selectConnector') }))}
              />
              <Input
                label={t('spaceForm.overhead')}
                name="overheadTaka"
                type="number"
                step="0.10"
                value={form.overheadTaka}
                onChange={change}
              />
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border-1.5 border-line bg-surface p-4 hover:border-line-strong">
            <input
              type="checkbox"
              className="h-5 w-5 accent-brand-primary"
              checked={form.backupPower}
              onChange={(e) => setForm((f) => ({ ...f, backupPower: e.target.checked }))}
            />
            <span className="flex flex-col">
              <span className="text-body font-medium text-ink">{t('spaceForm.backupLabel')}</span>
              <span className="text-caption text-ink-muted">{t('spaceForm.backupHint')}</span>
            </span>
          </label>

          {form.backupPower && (
            <div className="grid animate-rise-in gap-4 sm:grid-cols-3">
              <Select
                label={t('spaceForm.backupType')}
                name="backupType"
                value={form.backupType}
                onChange={change}
                options={[
                  { value: 'IPS', label: t('spaceForm.ips') },
                  { value: 'GENERATOR', label: t('spaceForm.generator') },
                ]}
              />
            </div>
          )}
        </FormSection>

        <div className="border-t border-line pt-6">
          <Button size="lg" onClick={create} isLoading={busy} disabled={!form.title.trim() || !form.line1.trim()}>
            {t('spaceForm.create')}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
