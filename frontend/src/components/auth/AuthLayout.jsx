'use client';
/**
 * Split layout for sign-in and sign-up: a green panel with the brand and a
 * parking illustration on the left, the form on the right. On small screens
 * the panel shrinks to a short header strip.
 */
import Link from 'next/link';
import LanguageToggle from '@/i18n/LanguageToggle';
import BrandMark from '@/components/brand/BrandMark';
import PatternBand from '@/components/home/PatternBand';
import BayIllustration from './BayIllustration';
import { useLanguage } from '@/i18n/LanguageProvider';

export default function AuthLayout({ title, subtitle, panelTitle, panelBn, panelBody, children, footer, wide = false }) {
  const { lang } = useLanguage();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* ------------------------------------------------ panel (desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-secondary text-ink-inverse lg:flex">
        <div className="px-10 pt-9">
          <Link href="/" className="inline-flex items-center gap-3 rounded-lg">
            <BrandMark onDark />
            <span className="font-display text-h2 font-bold">ParkShare &amp; Charge</span>
          </Link>
        </div>
        <div className="px-10">
          <BayIllustration className="w-full max-w-md" />
          {lang === 'en' && (
            <p lang="bn" className="mt-10 font-sans text-h3 font-semibold text-brand-accent">
              {panelBn}
            </p>
          )}
          <p className={lang === 'en' ? 'mt-1 max-w-sm font-display text-display-lg' : 'mt-10 max-w-sm font-display text-display-lg'}>
            {panelTitle}
          </p>
          {panelBody && <p className="mt-3 max-w-sm text-lead text-ink-inverse/75">{panelBody}</p>}
        </div>
        <div className="mt-10">
          <PatternBand />
        </div>
      </aside>

      {/* ------------------------------------------- header strip (mobile) */}
      <header className="flex h-16 items-center justify-between gap-3 bg-brand-secondary px-5 lg:hidden">
        <Link href="/" className="flex items-center gap-3 rounded-lg text-ink-inverse">
          <BrandMark onDark className="h-9 w-9" />
          <span className="font-display text-h2 font-bold">ParkShare</span>
        </Link>
        <LanguageToggle onDark />
      </header>

      {/* ------------------------------------------------------------ form */}
      <main className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:py-14">
        <div className={wide ? 'mx-auto w-full max-w-2xl' : 'mx-auto w-full max-w-md'}>
          <div className="mb-8 hidden justify-end lg:flex">
            <LanguageToggle />
          </div>
          <h1 className="text-display-lg">{title}</h1>
          {subtitle && <p className="mt-2 text-lead text-ink-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-line pt-6 text-body text-ink-muted">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
