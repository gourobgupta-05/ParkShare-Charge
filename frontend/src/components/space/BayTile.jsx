/**
 * A decorative top-down "bay" used as a listing's cover where there is no
 * photo: a row of painted bays on a tinted ground, with the ParkShare pin in
 * the middle one. Residential spaces are green, mall car parks marigold.
 * Drawn wide so it crops cleanly from a small card up to a full-width banner.
 */
import { cn } from '@/lib/formatters';

const BAYS = [-540, -420, -300, -180, -60, 60, 180, 300, 420, 540];

export default function BayTile({ isMall = false, hasCharger = false, className }) {
  const fill = isMall ? 'fill-brand-accent' : 'fill-brand-primary';
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 240"
      preserveAspectRatio="xMidYMid slice"
      className={cn('block h-full w-full', isMall ? 'bg-brand-accent-subtle' : 'bg-brand-primary-subtle', className)}
    >
      {/* kerb line and bay dividers */}
      <path d="M0 44 H1200" className="stroke-white" strokeWidth="10" />
      <g className="stroke-white" strokeWidth="8" strokeLinecap="round">
        {BAYS.map((x) => (
          <path key={x} d={`M${600 + x} 44 V196`} />
        ))}
      </g>
      {/* the bay this listing is: pin with a bolt if it has a charger */}
      <circle cx="600" cy="124" r="44" className={fill} />
      <path
        d="M600 94c-9.6 0-16.8 7-16.8 16.4 0 12.6 16.8 25.4 16.8 25.4s16.8-12.8 16.8-25.4C616.8 101 609.6 94 600 94z"
        className={isMall ? 'fill-ink' : 'fill-white'}
      />
      {hasCharger ? (
        <path d="M602.4 101l-9.6 12.8h6.7l-2.2 10.4 9.9-13.4h-6.8l2-9.8z" className={fill} />
      ) : (
        <circle cx="600" cy="110" r="5" className={fill} />
      )}
    </svg>
  );
}
