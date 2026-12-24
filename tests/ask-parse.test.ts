import { describe, it, expect } from 'vitest';
import { parseModelReply } from '@/lib/ask/parse';
import type { TableRow } from '@/lib/ask/table';

const rows: TableRow[] = [
  { kind: 'site', siteId: 's1', siteName: 'Site One', country: 'NGA', year: 2020, volume: 12 },
  { kind: 'site', siteId: 's1', siteName: 'Site One', country: 'NGA', year: 2021, volume: 18 },
  { kind: 'monthly', scope: 'global', year: 2020, month: 3, volume: 900 },
];

describe('parseModelReply', () => {
  it('accepts an answer whose periods exist in the table', () => {
    const out = parseModelReply(
      JSON.stringify({ answerable: true, answer: 'Site One rose to 18 in 2021.', periodsCited: ['2021'] }),
      rows,
    );
    expect(out).toMatchObject({ answerable: true, valid: true, periodsCited: ['2021'] });
  });

  it('accepts a monthly period that exists in the table', () => {
    const out = parseModelReply(
      JSON.stringify({ answerable: true, answer: 'Global flaring in March 2020 was 900.', periodsCited: ['2020-03'] }),
      rows,
    );
    expect(out.answerable).toBe(true);
  });

  it('rejects a cited period that is not in the table', () => {
    const out = parseModelReply(
      JSON.stringify({ answerable: true, answer: 'It rose in 1999.', periodsCited: ['1999'] }),
      rows,
    );
    expect(out).toEqual({ answerable: false, answer: '', periodsCited: [], valid: false });
  });

  it('returns the cannot-answer shape when the model declines', () => {
    const out = parseModelReply(JSON.stringify({ answerable: false, answer: '', periodsCited: [] }), rows);
    expect(out).toEqual({ answerable: false, answer: '', periodsCited: [], valid: true });
  });

  it('rejects an answer with no periods cited', () => {
    const out = parseModelReply(JSON.stringify({ answerable: true, answer: 'It rose.', periodsCited: [] }), rows);
    expect(out.valid).toBe(false);
  });

  it('treats malformed JSON as invalid rather than answerable', () => {
    const out = parseModelReply('not json at all', rows);
    expect(out.answerable).toBe(false);
    expect(out.valid).toBe(false);
  });

  it('strips a fenced code block around the JSON', () => {
    const raw = '```json\n{"answerable":true,"answer":"18 in 2021.","periodsCited":["2021"]}\n```';
    const out = parseModelReply(raw, rows);
    expect(out.answerable).toBe(true);
  });
});
