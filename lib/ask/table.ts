import { getDataset, type Site } from '@/lib/dataset';

export type TableRow = {
  kind: 'site' | 'monthly';
  siteId?: string;
  siteName?: string;
  country?: string;
  scope?: string;
  year: number;
  month?: number;
  volume: number;
};

export const MAX_ROWS = 2000;

export function buildFiguresTable(years: number[], siteIds: string[] | undefined) {
  const d = getDataset();
  const rows: TableRow[] = [];
  const yearsSet = new Set(years);

  const siteMap = new Map<string, Site>();
  for (const s of d.sites) siteMap.set(s.id, s);

  // Site annual figures for the requested sites and years.
  const requested = siteIds && siteIds.length > 0 ? siteIds : [];
  for (const id of requested) {
    const site = siteMap.get(id);
    if (!site) continue;
    const series = d.series[id] || {};
    for (const y of [...yearsSet].sort((a, b) => a - b)) {
      const v = series[String(y)];
      if (typeof v === 'number') {
        rows.push({
          kind: 'site',
          siteId: site.id,
          siteName: site.name,
          country: site.country,
          year: y,
          volume: v,
        });
      }
    }
  }

  // Monthly figures for the world and the five published countries.
  const monthly = d.monthly.filter(
    (m) => yearsSet.has(m.year) && (m.scope === 'global' || ['IRN', 'IRQ', 'LBY', 'RUS', 'VEN'].includes(m.scope)),
  );
  for (const m of monthly) {
    rows.push({ kind: 'monthly', scope: m.scope, year: m.year, month: m.month, volume: m.volume });
  }

  return { rows, tooLarge: rows.length > MAX_ROWS };
}

export function periodsFromTable(rows: TableRow[]): Set<string> {
  const set = new Set<string>();
  for (const r of rows) {
    set.add(String(r.year));
    if (typeof r.month === 'number') {
      set.add(`${r.year}-${String(r.month).padStart(2, '0')}`);
    }
  }
  return set;
}
