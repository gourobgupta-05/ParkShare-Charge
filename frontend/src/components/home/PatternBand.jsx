/**
 * One strip of rickshaw-art pattern. Used once per page at most, as a divider
 * between the hero and the content, so it stays a moment and not wallpaper.
 */
export default function PatternBand() {
  return (
    <svg aria-hidden="true" className="block h-7 w-full" preserveAspectRatio="none">
      <defs>
        <pattern id="ps-motif" width="56" height="28" patternUnits="userSpaceOnUse">
          <rect width="56" height="28" className="fill-surface-inverse" />
          <circle cx="14" cy="14" r="7" className="fill-brand-accent" />
          <circle cx="14" cy="14" r="3" className="fill-signal" />
          <path d="M28 4 L36 14 L28 24 L20 14Z" className="fill-brand-primary" />
          <circle cx="42" cy="14" r="7" className="fill-brand-accent" />
          <circle cx="42" cy="14" r="3" className="fill-signal" />
        </pattern>
      </defs>
      <rect width="100%" height="28" fill="url(#ps-motif)" />
    </svg>
  );
}
