import { buildFiguresTable } from '@/lib/ask/table';
import { SYSTEM_PROMPT } from '@/lib/ask/prompt';
import { parseModelReply } from '@/lib/ask/parse';
import { groqChat } from '@/lib/groq';
import { env, missing } from '@/lib/env';
import { jsonError } from '@/lib/http';

export const dynamic = 'force-dynamic';

type AskReply =
  | { status: 'answered'; question: string; answer: string; periodsCited: string[] }
  | { status: 'cannot_answer'; question: string; message: string }
  | { status: 'timeout'; question: string }
  | { status: 'error'; question: string; message: string };

export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError(400, 'bad_json', 'Could not parse the request body.');
  }

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (question.length < 1 || question.length > 300) {
    return jsonError(400, 'invalid_question', 'The question must be 1 to 300 characters.');
  }
  const requestId = typeof body.requestId === 'string' ? body.requestId : '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    return jsonError(400, 'invalid_request_id', 'requestId must be a UUID v4.');
  }

  const scope = (body.scope ?? {}) as { years?: unknown; siteIds?: unknown };
  const years = scope.years;
  if (!Array.isArray(years) || years.length === 0 || !years.every((y) => Number.isInteger(y))) {
    return jsonError(400, 'invalid_scope', 'scope.years must be a non-empty array of integers.');
  }
  if (scope.siteIds !== undefined && (!Array.isArray(scope.siteIds) || scope.siteIds.length > 50)) {
    return jsonError(400, 'invalid_scope', 'scope.siteIds must be an array of at most 50 identifiers.');
  }
  const siteIds = (scope.siteIds as string[] | undefined) ?? [];

  const { rows, tooLarge } = buildFiguresTable(years as number[], siteIds);
  if (tooLarge) {
    return jsonError(400, 'scope_too_large', 'Narrow the question to fewer sites or years.');
  }

  if (missing('GROQ_API_KEY')) {
    const reply: AskReply = { status: 'error', question, message: 'We could not answer right now. Try again.' };
    return Response.json(reply, { status: 503 });
  }

  const messages = [
    { role: 'system' as const, content: SYSTEM_PROMPT },
    { role: 'user' as const, content: `Figures:\n${JSON.stringify(rows)}\n\nQuestion: ${question}` },
  ];

  try {
    const raw = await groqChat(messages, { timeoutMs: 10_000, maxTokens: 512 });
    const parsed = parseModelReply(raw, rows);
    if (!parsed.valid || !parsed.answerable) {
      return Response.json({ status: 'cannot_answer', question, message: 'The published figures cannot answer this question.' } satisfies AskReply);
    }
    return Response.json({ status: 'answered', question, answer: parsed.answer, periodsCited: parsed.periodsCited } satisfies AskReply);
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      return Response.json({ status: 'timeout', question } satisfies AskReply);
    }
    console.error('[/api/ask]', (err as Error).message);
    return Response.json({ status: 'error', question, message: 'We could not answer right now. Try again.' } satisfies AskReply);
  }
}
