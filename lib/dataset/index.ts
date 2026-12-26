import fs from 'node:fs';
import path from 'node:path';

export type Site = {
  id: string;
  name: string;
  country: string;
  countryName?: string;
  lat: number;
  lng: number;
};

export type SeriesMap = Record<string, Partial<Record<string, number>>>;

export type MonthlyFigure = {
  scope: string;
  year: number;
  month: number;
  volume: number;
};

export type Manifest = {
  release: string;
  unit: string;
  yearRange: [number, number];
  sites: number;
  annualRows: number;
  droppedRows: number;
  monthlyRows: number;
  checksums: Record<string, string>;
  ingestedAt: string;
};

export type Dataset = {
  release: string;
  unit: string;
  yearRange: [number, number];
  minVolume: number;
  maxVolume: number;
  sites: Site[];
  series: SeriesMap;
  monthly: MonthlyFigure[];
};

let cached: Dataset | null = null;
let manifestCached: Manifest | null = null;

function dataDir() {
  return path.join(process.cwd(), 'data');
}

export function getDataset(): Dataset {
  if (cached) return cached;
  const raw = fs.readFileSync(path.join(dataDir(), 'dataset.json'), 'utf8');
  cached = JSON.parse(raw) as Dataset;
  return cached;
}

export function getManifest(): Manifest {
  if (manifestCached) return manifestCached;
  const raw = fs.readFileSync(path.join(dataDir(), 'manifest.json'), 'utf8');
  manifestCached = JSON.parse(raw) as Manifest;
  return manifestCached;
}

export function isValidYear(year: unknown): year is number {
  const range = getManifest().yearRange;
  return typeof year === 'number' && Number.isInteger(year) && year >= range[0] && year <= range[1];
}

export function sitesForYear(year: number) {
  const d = getDataset();
  const out: Array<Site & { volume: number }> = [];
  for (const site of d.sites) {
    const v = d.series[site.id]?.[String(year)];
    if (typeof v === 'number') {
      out.push({ ...site, volume: v });
    }
  }
  return out;
}

export function siteSeries(id: string) {
  const d = getDataset();
  const s = d.series[id] || {};
  return d.sites
    .filter((x) => x.id === id)
    .map((site) => ({
      site,
      series: Object.entries(s)
        .map(([year, volume]) => ({ year: Number(year), volume: volume as number }))
        .sort((a, b) => a.year - b.year),
    }))[0];
}

export function findSite(id: string) {
  const d = getDataset();
  return d.sites.find((s) => s.id === id) || null;
}
