import { describe, it, expect } from 'vitest';
import { GET as sitesIndex } from '@/app/api/sites/route';
import { GET as siteOne } from '@/app/api/sites/[id]/route';
import { POST as askPost } from '@/app/api/ask/route';
import { POST as reportPost } from '@/app/api/report/route';
import { POST as hidePost } from '@/app/api/staff/hide/route';

function req(url: string, init?: RequestInit) {
  return new Request(`http://localhost${url}`, init);
}

describe('GET /api/sites', () => {
  it('returns the sites for a valid year with cache headers', async () => {
    const res = await sitesIndex(req('/api/sites?year=2023'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { year: number; sites: unknown[] };
    expect(body.year).toBe(2023);
    expect(Array.isArray(body.sites)).toBe(true);
    expect(body.sites.length).toBeGreaterThan(0);
    expect(res.headers.get('cache-control')).toMatch(/max-age/);
  });

  it('rejects an invalid year', async () => {
    const res = await sitesIndex(req('/api/sites?year=1999'));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBeTruthy();
  });

  it('rejects a non-integer year', async () => {
    const res = await sitesIndex(req('/api/sites?year=abc'));
    expect(res.status).toBe(400);
  });
});

describe('GET /api/sites/[id]', () => {
  it('returns the yearly series for a real site', async () => {
    const res = await sitesIndex(req('/api/sites?year=2025'));
    const { sites } = (await res.json()) as { sites: { id: string }[] };
    const id = sites[0]?.id;
    expect(id).toBeTruthy();
    const one = await siteOne(req(`/api/sites/${encodeURIComponent(id)}`), {
      params: Promise.resolve({ id }),
    });
    expect(one.status).toBe(200);
    const body = (await one.json()) as {
      site: { id: string };
      unit: string;
      series: { year: number; volume: number }[];
    };
    expect(body.site.id).toBe(id);
    expect(body.unit).toBeTruthy();
    expect(Array.isArray(body.series)).toBe(true);
  });

  it('returns 404 for an unknown identifier', async () => {
    const res = await siteOne(req('/api/sites/nope-not-a-site'), {
      params: Promise.resolve({ id: 'nope-not-a-site' }),
    });
    expect(res.status).toBe(404);
  });
});

describe('POST /api/ask validation', () => {
  const scope = { years: [2024] };

  it('rejects an empty question before any model call', async () => {
    const res = await askPost(
      req('/api/ask', {
        method: 'POST',
        body: JSON.stringify({ question: '   ', requestId: crypto.randomUUID(), scope }),
      }),
    );
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('invalid_question');
  });

  it('rejects an over-length question before any model call', async () => {
    const res = await askPost(
      req('/api/ask', {
        method: 'POST',
        body: JSON.stringify({ question: 'x'.repeat(301), requestId: crypto.randomUUID(), scope }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it('rejects a bad request identifier', async () => {
    const res = await askPost(
      req('/api/ask', {
        method: 'POST',
        body: JSON.stringify({ question: 'What was global flaring in 2024?', requestId: 'nope', scope }),
      }),
    );
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('invalid_request_id');
  });

  it('rejects an invalid scope', async () => {
    const res = await askPost(
      req('/api/ask', {
        method: 'POST',
        body: JSON.stringify({ question: 'Anything?', requestId: crypto.randomUUID(), scope: { years: [] } }),
      }),
    );
    expect(res.status).toBe(400);
  });
});

describe('POST /api/report validation', () => {
  function formWith(photo: File | null, extra: Record<string, string> = {}) {
    const fd = new FormData();
    if (photo) fd.set('photo', photo);
    fd.set('lat', '5.5');
    fd.set('lng', '6.5');
    fd.set('requestId', crypto.randomUUID());
    for (const [k, v] of Object.entries(extra)) fd.set(k, v);
    return fd;
  }

  it('rejects a missing photo', async () => {
    const res = await reportPost(req('/api/report', { method: 'POST', body: formWith(null) }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('missing_photo');
  });

  it('rejects a text file renamed as an image, by content', async () => {
    const f = new File([new TextEncoder().encode('just some text')], 'photo.jpg', { type: 'image/jpeg' });
    const res = await reportPost(req('/api/report', { method: 'POST', body: formWith(f) }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('invalid_photo');
  });

  it('rejects a photo over 8 MB', async () => {
    const big = new Uint8Array(8 * 1024 * 1024 + 10);
    big.set([0xff, 0xd8, 0xff]);
    const f = new File([big], 'big.jpg', { type: 'image/jpeg' });
    const res = await reportPost(req('/api/report', { method: 'POST', body: formWith(f) }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('photo_too_large');
  });

  it('rejects out-of-range coordinates', async () => {
    const tiny = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16]);
    const f = new File([tiny], 'a.jpg', { type: 'image/jpeg' });
    const res = await reportPost(req('/api/report', { method: 'POST', body: formWith(f, { lat: '200' }) }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('invalid_lat');
  });
});

describe('POST /api/staff/hide', () => {
  it('returns 401 for a signed-out visitor', async () => {
    const res = await hidePost(
      req('/api/staff/hide', {
        method: 'POST',
        body: JSON.stringify({ id: crypto.randomUUID() }),
      }),
    );
    expect(res.status).toBe(401);
  });
});
