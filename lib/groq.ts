// Groq client: retries, timeouts and a small concurrency gate.
import { env } from '@/lib/env';

const MAX_CONCURRENT = 4;
let active = 0;
const queue: (() => void)[] = [];

async function acquire() {
  if (active < MAX_CONCURRENT) { active += 1; return; }
  await new Promise<void>((resolve) => queue.push(resolve));
  active += 1;
}
function release() {
  active -= 1;
  const next = queue.shift();
  if (next) next();
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export type GroqMessage = {
  role: 'system' | 'user';
  content: string | Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }>;
};

export async function groqChat(messages: GroqMessage[], opts: { timeoutMs: number; maxTokens?: number } = { timeoutMs: 10_000 }) {
  if (!env.groqKey) throw new Error('groq_unconfigured');
  await acquire();
  try {
    const delays = [1000, 2000, 4000];
    let attempt = 0;
    for (;;) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), opts.timeoutMs);
      try {
        const res = await fetch(`${env.groqBase}/chat/completions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.groqKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: env.groqModel,
            messages,
            temperature: 0,
            max_tokens: opts.maxTokens ?? 512,
            ...(process.env.GROQ_ZDR === '1' ? { store: false } : {}),
          }),
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.status === 429 && attempt < delays.length) {
          await sleep(delays[attempt]);
          attempt += 1;
          continue;
        }
        if (res.status >= 500 && attempt === 0) {
          await sleep(1000);
          attempt += 1;
          continue;
        }
        if (!res.ok) throw new Error(`groq_status_${res.status}`);
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        return data.choices?.[0]?.message?.content ?? '';
      } catch (err) {
        clearTimeout(timer);
        if ((err as Error).name === 'AbortError') throw err;
        if (attempt === 0 && !(err instanceof Error && err.message.startsWith('groq_status_'))) {
          await sleep(1000);
          attempt += 1;
          continue;
        }
        throw err;
      }
    }
  } finally {
    release();
  }
}
