/**
 * ============================================================================
 * 🔒 SHARED THEME — DO NOT EDIT INDIVIDUALLY
 * ============================================================================
 * Owned by the repo initializer. Any change = chore/contract/theme PR with
 * 2 approvals, so all four members stay visually identical.
 *
 * Brand:  Bottle green #0B6B4F · Marigold #F4A51C · Signal red #E23D3D (ui-refresh, Direction B)
 * Mood:   street-level, local and confident; one loud place per page
 * Scope:  LIGHT MODE ONLY. Do not write `dark:` variants.
 *
 * Every colour points at a CSS variable defined in src/app/globals.css, so a
 * palette fix is one line there and touches nobody's feature folder.
 *
 * ❌ NEVER write raw hex, bg-[#10B981], or default Tailwind colours
 *    (bg-emerald-500, text-slate-700) inside src/features/ or src/app/.
 * ✅ ALWAYS use the semantic tokens below: bg-surface, text-ink, border-line,
 *    bg-brand-primary, text-ink-muted, bg-warning-subtle …
 * ============================================================================
 */
// Token colours are CSS variables holding hex, so Tailwind cannot apply an
// opacity modifier (border-info/30) by itself. This returns the plain variable
// normally, and a color-mix() when a numeric opacity is asked for.
const v = (name) => ({ opacityValue }) =>
  opacityValue === undefined || String(opacityValue).startsWith('var(')
    ? `var(--${name})`
    : `color-mix(in srgb, var(--${name}) calc(${opacityValue} * 100%), transparent)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  // Light only — no `dark:` variants (enforced by check:tokens). 'class' with no
  // .dark class anywhere keeps it off without the `darkMode: false` warning.
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx,mdx}'],
  theme: {
    extend: {
      colors: {
        /* ------------------------------------------------------ brand --- */
        brand: {
          primary: v('brand-primary'),
          'primary-hover': v('brand-primary-hover'),
          'primary-subtle': v('brand-primary-subtle'),
          secondary: v('brand-secondary'),
          'secondary-soft': v('brand-secondary-soft'),
          accent: v('brand-accent'),
          'accent-subtle': v('brand-accent-subtle'),
        },

        /* --------------------------------------------------- surfaces --- */
        surface: {
          DEFAULT: v('surface'),
          raised: v('surface-raised'),
          sunken: v('surface-sunken'),
          inverse: v('surface-inverse'),
        },

        /* ------------------------------------------------------- text --- */
        ink: {
          DEFAULT: v('ink'),
          muted: v('ink-muted'),
          subtle: v('ink-subtle'),
          inverse: v('ink-inverse'),
          brand: v('ink-brand'),
          accent: v('ink-accent'),
        },

        /* ------------------------------------------------------ lines --- */
        line: {
          DEFAULT: v('line'),
          strong: v('line-strong'),
        },

        signal: v('signal'), // map routes and marks only

        /* --------------------------------------------------- feedback --- */
        success: {
          DEFAULT: v('success'),
          subtle: v('success-subtle'),
          fg: v('success-fg'),
        },
        warning: {
          DEFAULT: v('warning'),
          subtle: v('warning-subtle'),
          fg: v('warning-fg'),
        },
        danger: {
          DEFAULT: v('danger'),
          subtle: v('danger-subtle'),
          fg: v('danger-fg'),
        },
        info: {
          DEFAULT: v('info'),
          subtle: v('info-subtle'),
          fg: v('info-fg'),
        },

        /* ---------------------------------------- domain (ParkShare) ---- */
        // Meaning is fixed. Don't reuse these for decoration.
        charge: { live: v('brand-primary') },
        tariff: {
          peak: v('danger'),
          standard: v('info'),
          offpeak: v('success'),
        },
        escrow: {
          held: v('warning'),
          released: v('success'),
        },
        // Residential = deep green with white text; mall = marigold with ink text.
        property: {
          residential: v('brand-secondary'),
          mall: v('brand-accent'),
        },
      },

      fontFamily: {
        // Loaded via next/font in src/app/layout.js
        // Bangla glyphs fall through to Hind Siliguri in every stack.
        display: ['var(--font-display)', 'var(--font-bangla)', 'system-ui', 'sans-serif'], // Barlow Condensed
        sans: ['var(--font-sans)', 'var(--font-bangla)', 'system-ui', 'sans-serif'],       // IBM Plex Sans
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],                           // IBM Plex Mono
        bangla: ['var(--font-bangla)', 'var(--font-sans)', 'system-ui', 'sans-serif'],    // Hind Siliguri
      },

      fontSize: {
        // Barlow Condensed is narrow, so display sizes run larger than usual.
        hero: ['clamp(3.25rem, 6.4vw, 5.75rem)', { lineHeight: '0.95', letterSpacing: '-0.01em', fontWeight: '700' }],
        // Big money and energy readouts (mono face, tabular figures).
        figure: ['2.75rem', { lineHeight: '1', letterSpacing: '-0.02em' }],
        'display-lg': ['3rem', { lineHeight: '3rem', letterSpacing: '-0.01em', fontWeight: '700' }],
        display: ['2.25rem', { lineHeight: '2.5rem', letterSpacing: '-0.005em', fontWeight: '700' }],
        h1: ['1.875rem', { lineHeight: '2.25rem', fontWeight: '600' }],
        h2: ['1.5rem', { lineHeight: '1.875rem', fontWeight: '600' }],
        h3: ['1.25rem', { lineHeight: '1.625rem', fontWeight: '600' }],
        lead: ['1.125rem', { lineHeight: '1.75rem' }],
        body: ['0.9375rem', { lineHeight: '1.5rem' }],
        caption: ['0.8125rem', { lineHeight: '1.25rem' }],
        overline: ['0.75rem', { lineHeight: '1rem', letterSpacing: '0.06em', fontWeight: '600' }],
        // Buttons use the display face, so they need their own sizes.
        'btn-sm': ['0.9375rem', { lineHeight: '1', letterSpacing: '0.01em', fontWeight: '600' }],
        'btn-md': ['1.0625rem', { lineHeight: '1', letterSpacing: '0.01em', fontWeight: '600' }],
        'btn-lg': ['1.25rem', { lineHeight: '1', letterSpacing: '0.01em', fontWeight: '600' }],
      },

      borderRadius: {
        sm: '6px',
        DEFAULT: '10px', // inputs + buttons
        md: '10px',
        lg: '16px',      // cards
        xl: '24px',      // modals / sheets, large feature panels
        '2xl': '28px',   // home hero panels
      },

      borderWidth: { 1.5: '1.5px', 3: '3px' },

      boxShadow: {
        1: 'var(--shadow-1)',
        2: 'var(--shadow-2)',
        3: 'var(--shadow-3)',
        // Raised "pressed base" under solid buttons.
        press: '0 4px 0 -1px rgb(0 0 0 / 0.28)',
        'glow-charge': '0 0 0 4px rgb(11 107 79 / 0.18)',
        focus: '0 0 0 3px rgb(11 107 79 / 0.35)',
      },

      transitionDuration: { fast: '120ms', base: '200ms', slow: '320ms' },

      keyframes: {
        // THE SIGNATURE ELEMENT. Means exactly one thing: energy is flowing now.
        // Allowed in 3 places only — see docs/04-design-system.md.
        chargePulse: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgb(11 107 79 / 0.35)' },
          '50%': { boxShadow: '0 0 0 8px rgb(11 107 79 / 0)' },
        },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        menuIn: { from: { opacity: '0', transform: 'translateY(-8px)' } },
        riseIn: { from: { opacity: '0', transform: 'translateY(6px)' } },
      },
      animation: {
        'charge-pulse': 'chargePulse 2s ease-in-out infinite',
        shimmer: 'shimmer 1.4s infinite',
        // Responses to a user action (opening a menu or panel), not ambient motion.
        'menu-in': 'menuIn 180ms ease-out both',
        'rise-in': 'riseIn 220ms ease-out both',
      },
    },
  },
  plugins: [],
};
