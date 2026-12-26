'use client';

import { SiteChart, type Point } from './SiteChart';
import { IconBack } from './icons';

export type SiteDetailData = {
  site: { id: string; name: string; country: string; countryName?: string; lat: number; lng: number };
  unit: string;
  release?: string;
  series: Array<{ year: number; volume: number }>;
};

export function SiteDetailPanel({
  data,
  year,
  onSelectYear,
  onBack,
  showBack,
}: {
  data: SiteDetailData | null;
  year: number;
  onSelectYear?: (year: number) => void;
  onBack?: () => void;
  showBack?: boolean;
}) {
  if (!data) {
    return (
      <div className="p-4">
        <p className="font-body text-sm text-rail-muted">
          Select a flare point on the map to read its figures.
        </p>
      </div>
    );
  }
  const byYear = new Map(data.series.map((s) => [s.year, s.volume]));
  const points: Point[] = [];
  for (let y = 2012; y <= 2025; y += 1) {
    points.push({ year: y, volume: byYear.has(y) ? (byYear.get(y) as number) : null });
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      {showBack && onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-11 items-center gap-2 px-4 font-body text-sm -ml-4"
        >
          <IconBack className="h-5 w-5" />
          Back to map
        </button>
      ) : null}
      <h1 className="font-display text-[28px] leading-[34px] text-rail-ink">{data.site.name}</h1>
      <p className="font-mono text-xs text-rail-muted">
        {data.site.countryName || data.site.country} · {data.site.lat.toFixed(2)},{' '}
        {data.site.lng.toFixed(2)}
      </p>
      <p className="font-body text-sm text-rail-muted">
        Estimated volume by year, from satellite detections.
      </p>
      <SiteChart name={data.site.name} points={points} selectedYear={year} unit={data.unit} />
      <div>
        <div className="grid grid-cols-[72px_1fr] items-baseline border-b border-line-light py-2 font-body text-xs uppercase tracking-wide text-rail-muted">
          <span>Year</span>
          <span className="text-right">Volume ({data.unit})</span>
        </div>
        {points.map((p) => (
          <div
            key={p.year}
            className="grid grid-cols-[72px_1fr] items-baseline border-b border-line-light py-2"
          >
            <button
              type="button"
              onClick={() => onSelectYear?.(p.year)}
              className="text-left font-mono text-sm tabular-nums text-rail-ink underline-offset-2 hover:underline"
            >
              {p.year}
            </button>
            {typeof p.volume === 'number' ? (
              <span className="font-mono text-sm tabular-nums text-right text-rail-ink">
                {p.volume.toLocaleString('en-GB', { maximumSignificantDigits: 6 })}
              </span>
            ) : (
              <span className="font-body text-sm italic text-rail-muted text-right">
                No figures for this year.
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="font-body text-xs text-rail-muted">
        Each figure shows its year. The unit is shown with each value.
      </p>
      {data.release ? (
        <p className="font-mono text-xs text-rail-muted">Release {data.release}.</p>
      ) : null}
    </div>
  );
}
