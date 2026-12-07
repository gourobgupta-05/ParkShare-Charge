'use client';
/**
 * One line under the Profile → Push toggle saying what push means on THIS
 * browser right now, with a button to enable it when it isn't yet.
 */
import Button from '@/components/ui/Button';
import { cn } from '@/lib/formatters';
import { useLanguage } from '@/i18n/LanguageProvider';

export default function PushStatus({ push, enabled }) {
  const { t } = useLanguage();
  const { isConfigured, permission, token, isBusy, error, register } = push;

  let tone = 'muted';
  let text;
  let action = null;

  if (!enabled) {
    text = t('profile.pushStatus.off');
  } else if (!isConfigured) {
    text = t('profile.pushStatus.notConfigured');
  } else if (permission === 'denied') {
    tone = 'warning';
    text = t('profile.pushStatus.blocked');
  } else if (token) {
    tone = 'success';
    text = t('profile.pushStatus.on');
  } else {
    text = t('profile.pushStatus.notThisBrowser');
    action = (
      <Button size="sm" variant="outline" onClick={register} isLoading={isBusy}>
        {t('profile.pushStatus.enable')}
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-2 px-3" aria-live="polite">
      <p
        className={cn(
          'text-caption',
          tone === 'success' && 'text-success-fg',
          tone === 'warning' && 'text-warning-fg',
          tone === 'muted' && 'text-ink-muted'
        )}
      >
        {text}
      </p>
      {error && error !== 'NOT_CONFIGURED' && (
        <p className="text-caption text-danger-fg">{t(`profile.pushErrors.${error}`, t('profile.pushErrors.FAILED'))}</p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
}
