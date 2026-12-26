import { describe, it, expect } from 'vitest';
import { buildFiguresTable, periodsFromTable, MAX_ROWS, TOP_SITES_PER_YEAR } from '@/lib/ask/table';
import { getDataset } from '@/lib/dataset';

describe('buildFiguresTable', () => {
  it('carries the largest sites of the year when no site is named', () => {
    const { rows, tooLarge } = buildFiguresTable([2024], []);
    expect(tooLarge).toBe(false);
    const siteRows = rows.filter((r) => r.kind === 'site');
    expect(siteRows.length).toBe(TOP_SITES_PER_YEAR);
    expect(siteRows[0].rank).toBe(1);
    // Ranked largest first, so a question about the largest site is answerable.
    for (let i = 1; i < siteRows.length; i += 1) {
      expect(siteRows[i - 1].volume).toBeGreaterThanOrEqual(siteRows[i].volume);
    }
    expect(siteRows[0].siteName).toBeTruthy();
    expect(siteRows[0].country).toBeTruthy();
  });

  it('carries only the named site when one is given', () => {
    const d = getDataset();
    const id = d.sites.find((s) => typeof d.series[s.id]?.['2024'] === 'number')!.id;
    const { rows } = buildFiguresTable([2024], [id]);
    const siteRows = rows.filter((r) => r.kind === 'site');
    expect(siteRows.length).toBe(1);
    expect(siteRows[0].siteId).toBe(id);
  });

  it('carries the monthly series for the world and the five published countries', () => {
    const { rows } = buildFiguresTable([2024], []);
    const scopes = new Set(rows.filter((r) => r.kind === 'monthly').map((r) => r.scope));
    expect(scopes).toEqual(new Set(['global', 'IRN', 'IRQ', 'LBY', 'RUS', 'VEN']));
    const months = rows.filter((r) => r.kind === 'monthly' && r.scope === 'global');
    expect(months.length).toBe(12);
  });

  it('ignores a site identifier that is not in the dataset', () => {
    const { rows } = buildFiguresTable([2024], ['s_not_a_site']);
    expect(rows.filter((r) => r.kind === 'site')).toEqual([]);
  });

  it('stays within the row cap across the whole year range', () => {
    const years = Array.from({ length: 14 }, (_, i) => 2012 + i);
    const { rows, tooLarge } = buildFiguresTable(years, []);
    expect(rows.length).toBeLessThanOrEqual(MAX_ROWS);
    expect(tooLarge).toBe(false);
  });
});

describe('periodsFromTable', () => {
  it('lists a year for an annual row and a year and month for a monthly row', () => {
    const periods = periodsFromTable([
      { kind: 'site', siteId: 's1', year: 2020, volume: 1 },
      { kind: 'monthly', scope: 'global', year: 2020, month: 3, volume: 2 },
    ]);
    expect(periods.has('2020')).toBe(true);
    expect(periods.has('2020-03')).toBe(true);
    expect(periods.has('2020-04')).toBe(false);
  });
});
