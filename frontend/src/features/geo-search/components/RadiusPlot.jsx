'use client';
/**
 * RADIUS PLOT — OWNER: Tamal Deb Nath [TDN] (ui-refresh)
 * Shown in place of the street map when there is no Mapbox token. It is not a
 * street map: it plots the real results to scale around the search centre,
 * inside the search radius, so distance and direction are still true.
 */
import { PROPERTY_TYPE } from '@/lib/constants';
import { formatMoney, cn } from '@/lib/formatters';
import { useLanguage } from '@/i18n/LanguageProvider';

const SIZE = 480;
const R = 200; // radius ring, in SVG units

export default function RadiusPlot({ centre, results = [], selectedId, onSelect, radiusKm, note }) {
  const { t } = useLanguage();
  const kmPerDegLat = 111.32;
  const kmPerDegLng = 111.32 * Math.cos((centre.lat * Math.PI) / 180);
  const toXY = (lat, lng) => {
    const dx = (lng - centre.lng) * kmPerDegLng;
    const dy = (lat - centre.lat) * kmPerDegLat;
    return [SIZE / 2 + (dx / radiusKm) * R, SIZE / 2 - (dy / radiusKm) * R];
  };
  const pins = results.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  const rings = [0.25, 0.5, 0.75, 1];

  return (
    <div className="relative flex h-full min-h-[320px] flex-col overflow-hidden rounded-lg border border-line bg-surface-raised">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={t('search.plotAria', { count: pins.length, radius: radiusKm })}
        className="mx-auto h-full max-h-full w-full flex-1"
      >
        {/* faint street grid, decorative */}
        <g className="stroke-surface-sunken" strokeWidth="10" strokeLinecap="round">
          {[90, 200, 310, 400].map((v) => <path key={`h${v}`} d={`M10 ${v} H${SIZE - 10}`} />)}
          {[70, 170, 300, 410].map((v) => <path key={`v${v}`} d={`M${v} 10 V${SIZE - 10}`} />)}
        </g>
        {/* distance rings */}
        {rings.map((f) => (
          <circle
            key={f}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R * f}
            className={cn('fill-none', f === 1 ? 'stroke-brand-primary' : 'stroke-line')}
            strokeWidth={f === 1 ? 2.5 : 1.5}
            strokeDasharray={f === 1 ? '0' : '6 6'}
          />
        ))}
        <text x={SIZE / 2 + 6} y={SIZE / 2 - R - 8} className="fill-ink-brand font-sans" fontSize="15" fontWeight="600">
          {radiusKm} km
        </text>

        {/* you */}
        <circle cx={SIZE / 2} cy={SIZE / 2} r="16" className="fill-brand-primary/15" />
        <circle cx={SIZE / 2} cy={SIZE / 2} r="8" className="fill-ink" />
        <circle cx={SIZE / 2} cy={SIZE / 2} r="3.5" className="fill-white" />

        {/* results */}
        {pins.map((p) => {
          const [x, y] = toXY(p.lat, p.lng);
          const isMall = p.propertyType === PROPERTY_TYPE.MALL;
          const selected = String(p._id) === String(selectedId);
          const label = formatMoney(p.pricePerHourPoisha, { withSymbol: true });
          const w = 18 + label.length * 9;
          return (
            <g
              key={p._id}
              role="button"
              tabIndex={0}
              aria-label={t('search.pinAria', { title: p.title, price: formatMoney(p.pricePerHourPoisha) })}
              aria-pressed={selected}
              onClick={() => onSelect?.(p)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect?.(p))}
              className="cursor-pointer outline-none"
            >
              <path d={`M${x} ${y} l-7 -12 h14 z`} className={isMall ? 'fill-property-mall' : 'fill-property-residential'} />
              <rect
                x={x - w / 2}
                y={y - 44}
                width={w}
                height="32"
                rx="16"
                className={cn(
                  isMall ? 'fill-property-mall' : 'fill-property-residential',
                  selected && 'stroke-ink'
                )}
                strokeWidth={selected ? 3 : 0}
              />
              <text
                x={x}
                y={y - 23}
                textAnchor="middle"
                className={cn('font-mono', isMall ? 'fill-ink' : 'fill-white')}
                fontSize="15"
                fontWeight="500"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-caption text-ink-muted">
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-property-residential" />{t('common.residential')}</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-property-mall" />{t('common.mallShort')}</span>
        </span>
        <span>{note}</span>
      </div>
    </div>
  );
}
