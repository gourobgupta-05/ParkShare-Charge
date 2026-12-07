'use client';
/**
 * SEARCH — OWNER: Tamal Deb Nath [TDN]
 * Map dashboard: live coordinates, 1–5 km radius, category toggle, pinned
 * active slots. Every component on this page is [TDN]-owned, so this page is
 * safe to own outright rather than being a shared composite shell.
 */
import { useCallback, useEffect, useState } from 'react';
import useUserLocation from '@/features/geo-search/hooks/useUserLocation';
import useGeoSearch from '@/features/geo-search/hooks/useGeoSearch';
import MapCanvas from '@/features/geo-search/components/MapCanvas';
import RadiusSlider from '@/features/geo-search/components/RadiusSlider';
import ResultList from '@/features/geo-search/components/ResultList';
import PropertyTypeToggle from '@/features/property-filter/components/PropertyTypeToggle';
import FilterBar from '@/features/property-filter/components/FilterBar';
import { getCategoryCounts } from '@/features/property-filter/api/propertyFilter.api';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { PLATFORM } from '@/lib/constants';
import { useLanguage } from '@/i18n/LanguageProvider';

export default function SearchPage() {
  const { t } = useLanguage();
  const { coords, isPrecise, isLocating, error: locationError, locate } = useUserLocation();
  const { filters, updateFilter, resetFilters, results, summary, isLoading, error } = useGeoSearch(coords);
  const [selectedId, setSelectedId] = useState(null);
  const [counts, setCounts] = useState(null);

  // Category badge counts, scoped to the same radius as the map.
  useEffect(() => {
    let cancelled = false;
    getCategoryCounts({ lat: coords.lat, lng: coords.lng, radiusKm: filters.radiusKm })
      .then((data) => !cancelled && setCounts(data))
      .catch(() => !cancelled && setCounts(null));
    return () => {
      cancelled = true;
    };
  }, [coords.lat, coords.lng, filters.radiusKm]);

  const select = useCallback((property) => setSelectedId(property?._id ?? null), []);
  const widen = useCallback(
    () => updateFilter({ radiusKm: PLATFORM.SEARCH_RADIUS_MAX_KM, propertyType: 'ALL', hasCharger: undefined, backupPower: undefined }),
    [updateFilter]
  );

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-display-lg">{t('search.title')}</h1>
          <p className="mt-1 text-lead text-ink-muted">
            {isPrecise ? t('search.near') : t('search.centre')}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={locate} isLoading={isLocating}>
          <Icon name="pin" className="h-4 w-4" />
          {t('search.useLocation')}
        </Button>
      </header>

      {locationError && <Alert tone="warning" className="mt-4">{locationError}</Alert>}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* map column */}
        <section className="order-2 h-[420px] xl:sticky xl:top-6 xl:order-1 xl:h-[calc(100vh-180px)]">
          <MapCanvas
            centre={coords}
            results={results}
            selectedId={selectedId}
            onSelect={select}
            radiusKm={filters.radiusKm}
          />
        </section>

        {/* filters + results column */}
        <section className="order-1 flex flex-col gap-4 xl:order-2">
          <div className="flex flex-col gap-5 rounded-lg border border-line bg-surface-raised p-5 shadow-1">
            <PropertyTypeToggle
              value={filters.propertyType}
              onChange={(v) => updateFilter({ propertyType: v })}
              counts={counts}
            />
            <RadiusSlider value={filters.radiusKm} onChange={(v) => updateFilter({ radiusKm: v })} />
            <FilterBar filters={filters} onChange={updateFilter} onReset={resetFilters} />
          </div>

          <ResultList
            results={results}
            summary={summary}
            isLoading={isLoading}
            error={error}
            selectedId={selectedId}
            onSelect={select}
            onWiden={widen}
          />
        </section>
      </div>
    </main>
  );
}
