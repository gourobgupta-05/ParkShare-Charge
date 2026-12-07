/**
 * Top-down view of three painted bays: one empty, one with a car plugged into
 * a wall charger, one with a parked car. Decorative, so hidden from readers.
 */
export default function BayIllustration({ className }) {
  return (
    <svg viewBox="0 0 360 240" aria-hidden="true" className={className}>
      {/* kerb and bay lines */}
      <rect x="0" y="0" width="360" height="22" rx="4" className="fill-ink-inverse/10" />
      <g className="stroke-ink-inverse/70" strokeWidth="4" strokeLinecap="round">
        <path d="M10 34 V200" />
        <path d="M126 34 V200" />
        <path d="M242 34 V200" />
        <path d="M350 34 V200" />
      </g>
      {/* charger on the wall above the middle bay */}
      <rect x="170" y="4" width="26" height="34" rx="6" className="fill-ink-inverse" />
      <path d="M185 12l-6 9h4.5l-1.5 7 6.5-9.5h-4.5l1-6.5z" className="fill-brand-primary" />
      {/* cable to the car */}
      <path d="M183 38 C 183 60, 214 58, 214 82" className="fill-none stroke-brand-accent" strokeWidth="4" strokeLinecap="round" />
      {/* car in the middle bay (plugged in) */}
      <g>
        <rect x="146" y="70" width="76" height="128" rx="22" className="fill-brand-accent" />
        <rect x="156" y="92" width="56" height="26" rx="8" className="fill-surface-inverse" />
        <rect x="156" y="156" width="56" height="20" rx="7" className="fill-surface-inverse/80" />
      </g>
      {/* parked car on the right */}
      <g>
        <rect x="262" y="86" width="68" height="116" rx="20" className="fill-ink-inverse/90" />
        <rect x="271" y="106" width="50" height="22" rx="7" className="fill-brand-secondary" />
        <rect x="271" y="162" width="50" height="18" rx="6" className="fill-brand-secondary/80" />
      </g>
      {/* empty bay marked with a P */}
      <text x="68" y="138" textAnchor="middle" className="fill-ink-inverse/35 font-display" fontSize="64" fontWeight="700">
        P
      </text>
    </svg>
  );
}
