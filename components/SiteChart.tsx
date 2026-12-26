'use client';

import { useEffect, useRef } from 'react';

export type Point = { year: number; volume: number | null };

/**
 * The yearly series for one site, drawn as inline SVG with no chart library.
 * Gaps between years with figures are bridged with a dashed segment, and the
 * selected year carries a larger marker with its figure beside it.
 * @param {{ name: string, points: Point[], selectedYear: number, unit?: string }} props Site name, the full 2012 to 2025 series, the selected year and the volume unit.
 * @returns {React.ReactNode} The chart, with a text equivalent in the figures table below it.
 */
export function SiteChart({
  name,
  points,
  selectedYear,
  unit,
}: {
  name: string;
  points: Point[];
  selectedYear: number;
  unit?: string;
}) {
  const pathRef = useRef<SVGPathElement>(null);
  const W = 312;
  const H = 132;
  const padL = 34;
  const padR = 44;
  const padT = 10;
  const padB = 22;

  const values = points.map((p) => p.volume).filter((v): v is number => typeof v === 'number');
  const max = values.length ? Math.max(...values) : 1;
  const minYear = points.length ? points[0].year : 2012;
  const maxYear = points.length ? points[points.length - 1].year : 2025;
  const span = Math.max(1, maxYear - minYear);

  const x = (year: number) => padL + ((year - minYear) / span) * (W - padL - padR);
  const y = (v: number) => padT + (1 - v / max) * (H - padT - padB);

  // Split into contiguous runs of years with figures; gaps between runs are dashed.
  const segments: Array<Array<{ year: number; volume: number }>> = [];
  let cur: Array<{ year: number; volume: number }> = [];
  const sorted = [...points].sort((a, b) => a.year - b.year);
  for (const p of sorted) {
    if (typeof p.volume === 'number') {
      cur.push({ year: p.year, volume: p.volume as number });
    } else if (cur.length) {
      segments.push(cur);
      cur = [];
    }
  }
  if (cur.length) segments.push(cur);

  // Solid path across each contiguous segment.
  let d = '';
  for (const seg of segments) {
    seg.forEach((p, i) => {
      const cmd = i === 0 ? 'M' : 'L';
      d += `${cmd}${x(p.year).toFixed(1)} ${y(p.volume).toFixed(1)} `;
    });
  }

  // Dashed bridging segments across each gap (last point before, first point after).
  const gaps: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  for (let i = 1; i < segments.length; i += 1) {
    const last = segments[i - 1][segments[i - 1].length - 1];
    const first = segments[i][0];
    gaps.push({ x1: x(last.year), y1: y(last.volume), x2: x(first.year), y2: y(first.volume) });
  }

  const peakYear = values.length
    ? points.reduce<{ year: number; volume: number }>(
        (best, p) =>
          typeof p.volume === 'number' && p.volume > best.volume
            ? { year: p.year, volume: p.volume }
            : best,
        { year: minYear, volume: -Infinity },
      ).year
    : null;

  useEffect(() => {
    const el = pathRef.current;
    if (!el) return;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const len = el.getTotalLength();
    if (!len) return;
    el.style.transition = 'none';
    el.style.strokeDasharray = String(len);
    el.style.strokeDashoffset = String(len);
    // force layout
    void el.getBoundingClientRect();
    el.style.transition = 'stroke-dashoffset 300ms ease-out';
    el.style.strokeDashoffset = '0';
  }, [d, name]);

  const selectedVolume = points.find((p) => p.year === selectedYear)?.volume;
  const selected =
    typeof selectedVolume === 'number' ? { year: selectedYear, volume: selectedVolume } : null;

  const label = peakYear
    ? `${name}, ${minYear} to ${maxYear}, peak year ${peakYear}`
    : `${name}, ${minYear} to ${maxYear}, no figures`;

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      preserveAspectRatio="xMidYMid meet"
    >
      <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="stroke-line-light" strokeWidth="1" />
      {/* y axis: Volume label, mono xs (spec 5.2.1) */}
      <text
        x={4}
        y={padT + 8}
        textAnchor="start"
        className="fill-rail-muted font-mono text-xs"
        fontSize="10"
      >
        Volume
      </text>
      {[minYear, Math.round((minYear + maxYear) / 2), maxYear].map((yr, i) => (
        <text
          key={yr}
          x={i === 0 ? padL : i === 2 ? W - padR : x(yr)}
          y={H - 6}
          textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
          className="fill-rail-muted font-mono text-xs"
          fontSize="10"
        >
          {yr}
        </text>
      ))}
      {/* Dashed segments across missing-year gaps */}
      {gaps.map((g, i) => (
        <line
          key={`gap-${i}`}
          x1={g.x1}
          y1={g.y1}
          x2={g.x2}
          y2={g.y2}
          strokeWidth="2"
          strokeDasharray="4 4"
          strokeLinecap="round"
          className="stroke-rail-ink motion-reduce:opacity-100"
        />
      ))}
      <path
        ref={pathRef}
        data-series="volume"
        d={d}
        fill="none"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        className="stroke-rail-ink"
      />
      {segments.flatMap((seg) =>
        seg.map((p) => (
          <circle
            key={`${p.year}`}
            cx={x(p.year)}
            cy={y(p.volume)}
            r={p.year === selectedYear ? 6 : 4}
            strokeWidth="1"
            className={
              p.year === selectedYear ? 'fill-flare stroke-rail-ink' : 'fill-rail-ink stroke-none'
            }
          />
        )),
      )}
      {selected ? (
        <text
          x={Math.min(x(selected.year) + 10, W - 2)}
          y={Math.max(y(selected.volume) + 3, padT + 6)}
          textAnchor={x(selected.year) > W - padR - 20 ? 'end' : 'start'}
          className="fill-rail-ink font-mono text-xs tabular-nums"
          fontSize="10"
        >
          {selected.volume.toLocaleString('en-GB', { maximumSignificantDigits: 3 })}
          {unit ? ` ${unit}` : ''}
        </text>
      ) : null}
    </svg>
  );
}
