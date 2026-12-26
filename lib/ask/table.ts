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
  rank?: number;
};

export const MAX_ROWS = 2000;

/** The most sites per year the table carries when no site is named. */
export const TOP_SITES_PER_YEAR = 100;

/** The monthly series published in this release: the world and five countries. */
const MONTHLY_SCOPES = ['global', 'IRN', 'IRQ', 'LBY', 'RUS', 'VEN'];

/**
 * Builds the figures table a question is answered from. It holds the published
 * monthly series for the world and the five countries, the annual figures of
 * any named sites, and otherwise the largest sites of each year in scope, so a
 * question about which site flared most is answerable. Every figure is a
 * published figure; nothing is estimated, interpolated or extrapolated.
 * @param {number[]} years The years in scope.
 * @param {string[] | undefined} siteIds Up to 50 site identifiers, or none.
 * @returns {{ rows: TableRow[], tooLarge: boolean }} The rows, and whether the scope exceeds the row cap.
 */
export function buildFiguresTable(years: number[], siteIds: string[] | undefined) {
  const d = getDataset();
  const rows: TableRow[] = [];
  const yearsSet = new Set(years);
  const sortedYears = [...yearsSet].sort((a, b) => a - b);

  // Monthly figures first, because they are the fixed part of the budget.
  for (const m of d.monthly) {
    if (!yearsSet.has(m.year) || !MONTHLY_SCOPES.includes(m.scope)) continue;
    rows.push({ kind: 'monthly', scope: m.scope, year: m.year, month: m.month, volume: m.volume });
  }

  const siteMap = new Map<string, Site>();
  for (const s of d.sites) siteMap.set(s.id, s);
  const requested = siteIds && siteIds.length > 0 ? siteIds : [];

  if (requested.length > 0) {
    for (const id of requested) {
      const site = siteMap.get(id);
      if (!site) continue;
      const series = d.series[id] || {};
      for (const y of sortedYears) {
        const v = series[String(y)];
        if (typeof v === 'number') {
          rows.push({
            kind: 'site',
            siteId: site.id,
            siteName: site.name,
            country: site.countryName || site.country,
            year: y,
            volume: v,
          });
        }
      }
    }
  } else if (sortedYears.length > 0) {
    // Share what is left of the row budget evenly across the years in scope.
    const budget = Math.max(0, MAX_ROWS - rows.length);
    const perYear = Math.min(TOP_SITES_PER_YEAR, Math.floor(budget / sortedYears.length));
    for (const y of sortedYears) {
      if (perYear === 0) break;
      const forYear: Array<{ site: Site; volume: number }> = [];
      for (const site of d.sites) {
        const v = d.series[site.id]?.[String(y)];
        if (typeof v === 'number') forYear.push({ site, volume: v });
      }
      forYear.sort((a, b) => b.volume - a.volume);
      forYear.slice(0, perYear).forEach(({ site, volume }, index) => {
        rows.push({
          kind: 'site',
          siteId: site.id,
          siteName: site.name,
          country: site.countryName || site.country,
          year: y,
          volume,
          rank: index + 1,
        });
      });
    }
  }

  return { rows, tooLarge: rows.length > MAX_ROWS };
}

/**
 * Every period the table can cite: a year for an annual figure, and a year and
 * month for a monthly figure. An answer citing anything else is rejected.
 * @param {TableRow[]} rows The table the answer was built from.
 * @returns {Set<string>} The citable periods.
 */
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
