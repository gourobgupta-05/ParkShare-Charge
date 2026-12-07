'use client';
/**
 * Top bar for the home page. Signed-out visitors see sign-in links; signed-in
 * users get one button back to their own start page.
 */
import Link from 'next/link';
import { useAuth, HOME_BY_ROLE } from '@/context/AuthContext';
import { buttonStyles } from '@/components/ui/Button';
import BrandMark from '@/components/brand/BrandMark';
import { useLanguage } from '@/i18n/LanguageProvider';
import LanguageToggle from '@/i18n/LanguageToggle';

export default function HomeTopBar() {
  const { user, isLoading } = useAuth();
  const { t } = useLanguage();
  // Hold the space while the session check runs, so the hero doesn't jump.
  if (isLoading) return <div className="h-[4.75rem]" aria-hidden="true" />;

  return (
    <header className="mx-auto flex h-[4.75rem] max-w-6xl items-center gap-3 px-5 sm:gap-6 md:px-8">
      <Link href="/" className="flex items-center gap-3 rounded-lg">
        <BrandMark />
        <span className="font-display text-h2 font-bold text-ink">
          ParkShare <span className="hidden font-sans text-body font-medium text-ink-muted sm:inline">{t('home.top.andCharge')}</span>
        </span>
      </Link>
      <nav aria-label={t('nav.main')} className="ml-auto flex items-center gap-1 sm:gap-2">
        <LanguageToggle />
        {user ? (
          <Link href={HOME_BY_ROLE[user.role] || '/profile'} className={buttonStyles({ size: 'sm' })}>
            <span className="hidden sm:inline">{t('home.top.dashboard')}</span>
            <span className="sm:hidden">{t('home.top.dashboardShort')}</span>
          </Link>
        ) : (
          <>
            <Link href="/search" className="hidden rounded-full px-3 py-2 font-medium text-ink hover:bg-surface-sunken md:block">
              {t('home.top.findParking')}
            </Link>
            <Link href="/register/host" className="hidden rounded-full px-3 py-2 font-medium text-ink hover:bg-surface-sunken md:block">
              {t('home.top.listSpace')}
            </Link>
            <Link href="/login" className={buttonStyles({ variant: 'outline', size: 'sm' })}>
              {t('home.top.signIn')}
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
