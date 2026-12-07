'use client';
/**
 * Home hero illustration: a stylised street grid with a route drawn from the
 * driver to a home garage with a charger. Not a real place and not to scale.
 * The route draws once on load and the pin drops in (globals.css: .route-draw,
 * .pin-drop); both are skipped under prefers-reduced-motion.
 */
import { useLanguage } from '@/i18n/LanguageProvider';

export default function StreetMap() {
  const { t } = useLanguage();
  return (
    <svg
      viewBox="0 0 600 460"
      role="img"
      aria-label={t('home.map.alt')}
      className="block h-auto w-full rounded-2xl bg-surface-raised shadow-3"
    >
      {/* main roads */}
      <g className="fill-none stroke-surface-sunken" strokeWidth="18" strokeLinecap="round">
        <path d="M40 120 H560" />
        <path d="M40 330 H560" />
        <path d="M170 30 V430" />
        <path d="M420 30 V430" />
      </g>
      {/* side streets */}
      <g className="fill-none stroke-surface-sunken" strokeWidth="9" strokeLinecap="round" opacity="0.7">
        <path d="M40 225 H560" />
        <path d="M295 30 V430" />
        <path d="M80 40 L150 110" />
        <path d="M470 260 L560 400" />
      </g>

      {/* mall car park */}
      <g>
        <rect x="436" y="248" width="128" height="62" rx="14" className="fill-brand-accent-subtle" />
        <rect x="454" y="264" width="30" height="30" rx="8" className="fill-brand-accent" />
        <text x="469" y="285" textAnchor="middle" className="fill-ink font-display" fontSize="20" fontWeight="700">P</text>
        <text x="494" y="286" className="fill-ink-muted font-sans" fontSize="18" fontWeight="600">{t('home.map.mall')}</text>
      </g>
      {/* park */}
      <rect x="190" y="245" width="86" height="66" rx="16" className="fill-brand-primary-subtle" />
      <rect x="315" y="140" width="86" height="66" rx="16" className="fill-surface-sunken" opacity="0.6" />

      {/* route: you → garage with charger */}
      <path
        className="route-draw fill-none stroke-signal"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M100 282 V330 H295 V225 H420 V175 H462"
      />

      {/* you */}
      <g>
        <circle cx="100" cy="282" r="11" className="fill-ink" />
        <circle cx="100" cy="282" r="4.5" className="fill-white" />
        <rect x="52" y="230" width="96" height="36" rx="18" className="fill-ink" />
        <text x="100" y="254" textAnchor="middle" className="fill-white font-sans" fontSize="18" fontWeight="600">
          {t('home.map.you')}
        </text>
      </g>

      {/* destination: home garage with charger */}
      <g className="pin-drop">
        <circle cx="490" cy="170" r="27" className="fill-brand-primary" />
        <path
          className="fill-white"
          d="M490 152c-6 0-10.5 4.4-10.5 10.2 0 7.8 10.5 15.8 10.5 15.8s10.5-8 10.5-15.8c0-5.8-4.5-10.2-10.5-10.2z"
        />
        <path className="fill-brand-primary" d="M491.5 156.5l-6 8h4.2l-1.4 6.5 6.2-8.4h-4.3l1.3-6.1z" />
        <rect x="404" y="50" width="172" height="68" rx="16" className="fill-white stroke-line" strokeWidth="1.5" />
        <text x="422" y="80" className="fill-ink font-display" fontSize="24" fontWeight="700">{t('home.map.homeGarage')}</text>
        <text x="422" y="104" className="fill-ink-brand font-sans" fontSize="16" fontWeight="600">{t('home.map.evCharger')}</text>
      </g>
    </svg>
  );
}
