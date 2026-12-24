import { groqChat } from '@/lib/groq';
import { env } from '@/lib/env';

export type Classification = 'flare' | 'not_a_flare' | 'unclear' | 'not_classified';

const CLASSIFY_PROMPT = `You classify a photo for a gas-flaring report map.
Reply with exactly one of these words and nothing else: flare, not_a_flare, unclear.
Use flare when a flame or burning gas is visible. Use not_a_flare when the photo clearly shows no flame and no burning gas. Use unclear when the image is too dark, too distant or ambiguous.`;

export async function classifyPhoto(bytes: Uint8Array, mime: string): Promise<Classification> {
  if (!env.groqKey) return 'not_classified';
  const b64 = Buffer.from(bytes).toString('base64');
  try {
    const reply = await groqChat(
      [
        { role: 'system', content: CLASSIFY_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Classify this photo.' },
            { type: 'image_url', image_url: { url: `data:${mime};base64,${b64}` } },
          ],
        },
      ],
      { timeoutMs: 15_000, maxTokens: 16 },
    );
    const word = reply.trim().toLowerCase().replace(/[^a-z_]/g, '');
    if (word === 'flare' || word === 'not_a_flare' || word === 'unclear') return word;
    return 'not_classified';
  } catch {
    return 'not_classified';
  }
}
