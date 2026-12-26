import { test, expect } from '@playwright/test';

test.describe('API contracts', () => {
  test('GET /api/sites returns the documented shape and cache header', async ({ request }) => {
    const res = await request.get('/api/sites?year=2024');
    expect(res.status()).toBe(200);
    expect(res.headers()['cache-control']).toContain('stale-while-revalidate');
    const body = (await res.json()) as {
      year: number;
      unit: string;
      release: string;
      sites: Array<{ id: string; name: string; lat: number; lng: number; volume: number }>;
    };
    expect(body.year).toBe(2024);
    expect(body.unit).toBeTruthy();
    expect(body.release).toBeTruthy();
    expect(body.sites.length).toBeGreaterThan(0);
    const s = body.sites[0];
    for (const key of ['id', 'name', 'lat', 'lng', 'volume']) expect(s).toHaveProperty(key);
  });

  test('GET /api/sites rejects a year outside the range', async ({ request }) => {
    const res = await request.get('/api/sites?year=2026');
    expect(res.status()).toBe(400);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe('invalid_year');
    expect(body.error.message).toBe('Year must be between 2012 and 2025.');
  });

  test('GET /api/sites/[id] returns the yearly series, and 404 for an unknown identifier', async ({ request }) => {
    const list = await request.get('/api/sites?year=2025');
    const { sites } = (await list.json()) as { sites: Array<{ id: string }> };
    const res = await request.get(`/api/sites/${encodeURIComponent(sites[0].id)}`);
    expect(res.status()).toBe(200);
    const body = (await res.json()) as { site: { id: string }; series: Array<{ year: number; volume: number }> };
    expect(body.site.id).toBe(sites[0].id);
    expect(body.series.length).toBeGreaterThan(0);
    const years = body.series.map((x) => x.year);
    expect([...years].sort((a, b) => a - b)).toEqual(years);

    const missing = await request.get('/api/sites/s_not_a_site');
    expect(missing.status()).toBe(404);
    expect(((await missing.json()) as { error: { code: string } }).error.code).toBe('unknown_site');
  });

  test('POST /api/ask refuses an empty question, a bad request id and an empty scope', async ({ request }) => {
    const id = '11111111-1111-4111-8111-111111111111';
    const empty = await request.post('/api/ask', { data: { question: '  ', requestId: id, scope: { years: [2024] } } });
    expect(empty.status()).toBe(400);
    expect(((await empty.json()) as { error: { code: string } }).error.code).toBe('invalid_question');

    const badId = await request.post('/api/ask', { data: { question: 'Anything?', requestId: 'no', scope: { years: [2024] } } });
    expect(((await badId.json()) as { error: { code: string } }).error.code).toBe('invalid_request_id');

    const badScope = await request.post('/api/ask', { data: { question: 'Anything?', requestId: id, scope: { years: [] } } });
    expect(((await badScope.json()) as { error: { code: string } }).error.code).toBe('invalid_scope');
  });

  test('POST /api/report refuses a missing photo and a file that is not an image by content', async ({ request }) => {
    const missing = await request.post('/api/report', {
      multipart: { lat: '4.8', lng: '7.0', requestId: '11111111-1111-4111-8111-111111111111' },
    });
    expect(missing.status()).toBe(400);
    expect(((await missing.json()) as { error: { code: string } }).error.code).toBe('missing_photo');

    const renamed = await request.post('/api/report', {
      multipart: {
        lat: '4.8',
        lng: '7.0',
        requestId: '11111111-1111-4111-8111-111111111112',
        photo: { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('plain text, not an image') },
      },
    });
    expect(renamed.status()).toBe(400);
    expect(((await renamed.json()) as { error: { code: string } }).error.code).toBe('invalid_photo');
  });

  test('the staff routes refuse a signed-out caller', async ({ request }) => {
    const me = await request.get('/api/staff/me');
    expect(me.status()).toBe(200);
    expect(await me.json()).toMatchObject({ signedIn: false, staff: false });

    const list = await request.get('/api/staff/hide');
    expect(list.status()).toBe(401);

    const hide = await request.post('/api/staff/hide', { data: { id: '11111111-1111-4111-8111-111111111111' } });
    expect(hide.status()).toBe(401);
  });

  test('the outline fallback is bundled and parses as country features', async ({ request }) => {
    const res = await request.get('/fallback/outline.json');
    expect(res.status()).toBe(200);
    const body = (await res.json()) as { type: string; features: unknown[] };
    expect(body.type).toBe('FeatureCollection');
    expect(body.features.length).toBeGreaterThan(100);
  });
});
