import { periodsFromTable, type TableRow } from './table';

export type ParsedAnswer =
  | { answerable: true; answer: string; periodsCited: string[]; valid: boolean }
  | { answerable: false; answer: ''; periodsCited: string[]; valid: boolean };

export function parseModelReply(raw: string, rows: TableRow[]): ParsedAnswer {
  let obj: unknown;
  try {
    const cleaned = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
    obj = JSON.parse(cleaned);
  } catch {
    return { answerable: false, answer: '', periodsCited: [], valid: false };
  }
  const o = obj as { answerable?: unknown; answer?: unknown; periodsCited?: unknown };
  const answerable = o.answerable === true;
  const answer = typeof o.answer === 'string' ? o.answer.trim() : '';
  const periodsCited = Array.isArray(o.periodsCited)
    ? o.periodsCited.filter((p): p is string => typeof p === 'string')
    : [];

  if (!answerable) {
    return { answerable: false, answer: '', periodsCited: [], valid: true };
  }
  if (!answer || periodsCited.length === 0) {
    return { answerable: false, answer: '', periodsCited: [], valid: false };
  }
  const allowed = periodsFromTable(rows);
  for (const p of periodsCited) {
    if (!allowed.has(p)) {
      return { answerable: false, answer: '', periodsCited: [], valid: false };
    }
  }
  return { answerable: true, answer, periodsCited, valid: true };
}
