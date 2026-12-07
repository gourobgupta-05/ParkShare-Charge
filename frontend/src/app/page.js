'use client';
/** 🔒 Landing page. Copy and layout from the ui-refresh "Street" direction. All copy is in locales/*.json (home.*). */
import Link from 'next/link';
import { buttonStyles } from '@/components/ui/Button';
import BrandMark from '@/components/brand/BrandMark';
import HomeTopBar from '@/components/home/HomeTopBar';
import StreetMap from '@/components/home/StreetMap';
import PatternBand from '@/components/home/PatternBand';
import { useLanguage } from '@/i18n/LanguageProvider';

const STEPS = [
  { key: 's1', dot: 'bg-brand-primary text-white' },
  { key: 's2', dot: 'bg-brand-accent text-ink' },
  { key: 's3', dot: 'bg-signal text-white' },
];

const AUDIENCES = [
  {
    key: 'drivers',
    accent: 'চালকদের জন্য',
    points: ['d1', 'd2', 'd3'],
    cta: { href: '/register/driver', key: 'driversCta', variant: 'primary' },
    tone: 'bg-brand-primary-subtle',
    accentTone: 'text-ink-brand',
    bullet: 'bg-brand-primary',
  },
  {
    key: 'hosts',
    accent: 'হোস্টদের জন্য',
    points: ['h1', 'h2', 'h3'],
    cta: { href: '/register/host', key: 'hostsCta', variant: 'accent' },
    tone: 'bg-brand-accent-subtle',
    accentTone: 'text-ink-accent',
    bullet: 'bg-brand-accent',
  },
];

const FOOTER_LINKS = [
  { href: '/search', key: 'findParking' },
  { href: '/register/host', key: 'listSpace' },
  { href: '/login', key: 'signIn' },
];

export default function HomePage() {
  const { lang, t } = useLanguage();
  // The small Bangla accent lines would only repeat the heading in Bangla mode.
  const showAccent = lang === 'en';
  return (
    <>
      <HomeTopBar />

      <main>
        {/* ------------------------------------------------------------ hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-6 md:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:pb-20 lg:pt-10">
          <div>
            {showAccent && (
              <p lang="bn" className="mb-2 font-sans text-h3 font-semibold text-ink-brand">
                পার্ক করুন, চার্জ করুন
              </p>
            )}
            <h1 className="text-hero text-ink">{t('home.hero.title')}</h1>
            <p className="mt-6 max-w-[32em] text-lead text-ink-muted">{t('home.hero.body')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/search" className={buttonStyles({ size: 'lg' })}>
                {t('home.hero.findParking')}
              </Link>
              <Link href="/register/host" className={buttonStyles({ size: 'lg', variant: 'outline' })}>
                {t('home.hero.listSpace')}
              </Link>
            </div>
          </div>
          <StreetMap />
        </section>

        <PatternBand />

        {/* ---------------------------------------------------- how it works */}
        <section aria-labelledby="how-title" className="bg-surface-raised py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <h2 id="how-title" className="text-display-lg">{t('home.how.title')}</h2>
            <p className="mt-2 text-lead text-ink-muted">{t('home.how.subtitle')}</p>

            <ol className="mt-10 grid gap-6 md:grid-cols-3 md:gap-8">
              {STEPS.map((s, i) => (
                <li key={s.key} className="relative grid grid-cols-[58px_1fr] gap-4 md:block">
                  {/* dashed road from this stop to the next one */}
                  {i < STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-6 left-[27px] top-[58px] border-l-4 border-dashed border-line md:-right-8 md:bottom-auto md:left-[58px] md:top-[27px] md:border-l-0 md:border-t-4"
                    />
                  )}
                  <span
                    className={`relative z-10 grid h-[58px] w-[58px] place-items-center rounded-full font-display text-display ${s.dot}`}
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="mt-1 text-h1 md:mt-5">{t(`home.how.${s.key}t`)}</h3>
                    <p className="mt-1.5 max-w-[22em] text-body text-ink-muted">{t(`home.how.${s.key}b`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ------------------------------------------------ drivers and hosts */}
        <section aria-label={t('home.aud.label')} className="mx-auto grid max-w-6xl gap-6 px-5 py-16 md:px-8 lg:grid-cols-2 lg:py-20">
          {AUDIENCES.map((a) => (
            <article key={a.key} className={`flex flex-col gap-5 rounded-2xl p-7 md:p-10 ${a.tone}`}>
              <div>
                {showAccent && (
                  <p lang="bn" className={`mb-1 font-sans text-h3 font-semibold ${a.accentTone}`}>
                    {a.accent}
                  </p>
                )}
                <h2 className="text-display-lg">{t(`home.aud.${a.key}Title`)}</h2>
              </div>
              <ul className="grid gap-3">
                {a.points.map((p) => (
                  <li key={p} className="flex gap-3 text-lead">
                    <span aria-hidden="true" className={`mt-2.5 h-2.5 w-2.5 shrink-0 rounded-full ${a.bullet}`} />
                    {t(`home.aud.${p}`)}
                  </li>
                ))}
              </ul>
              <Link
                href={a.cta.href}
                className={buttonStyles({ variant: a.cta.variant, size: 'lg', className: 'mt-auto self-start' })}
              >
                {t(`home.aud.${a.cta.key}`)}
              </Link>
            </article>
          ))}
        </section>
      </main>

      {/* ---------------------------------------------------------- footer */}
      <footer className="bg-brand-secondary text-ink-inverse">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 md:flex-row md:items-center md:justify-between md:px-8">
          <div className="flex items-center gap-3">
            <BrandMark onDark />
            <div>
              <p className="font-display text-h2 font-bold">ParkShare &amp; Charge</p>
              <p className="text-body text-ink-inverse/75">{t('home.footer.tagline')}</p>
            </div>
          </div>
          <nav aria-label={t('home.footer.label')} className="flex flex-wrap gap-x-6 gap-y-3">
            {FOOTER_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="rounded font-medium underline-offset-4 hover:underline">
                {t(`home.footer.${l.key}`)}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </>
  );
}
