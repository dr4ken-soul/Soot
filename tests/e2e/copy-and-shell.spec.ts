import { test, expect } from '@playwright/test';

test.describe('copy, footer and shell', () => {
  test('the footer carries the source, the licence, the basemap credit and the report prompt', async ({ page }, testInfo) => {
    await page.goto('/method');
    const footer = page.locator('footer').first();
    await expect(footer).toContainText(
      'Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines. VIIRS Nightfire, 2012 to 2025.',
    );
    await expect(footer).toContainText('Licence: CC BY-NC 4.0. Non-commercial, with no advertising and no paid tier.');
    await expect(footer).toContainText('OpenFreeMap © OpenMapTiles Data from OpenStreetMap.');
    await expect(footer.getByRole('link', { name: 'Saw a flare? Report it.' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Method' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Licence' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Staff' })).toBeVisible();
    void testInfo;
  });

  test('the method page states the limits and holds the pipeline diagram and the mockups', async ({ page }) => {
    await page.goto('/method');
    await expect(page.getByRole('heading', { name: 'Method.' })).toBeVisible();
    for (const heading of [
      'Where the figures come from',
      'What the figures are',
      'What the figures are not',
      'How often they update',
      'Photo reports',
    ]) {
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }
    await expect(
      page.getByText('They are not measurements taken at the site, and they do not show who is responsible for a flare.'),
    ).toBeVisible();
    for (const stage of ['Before', 'Process', 'Outcome']) {
      await expect(page.getByText(stage, { exact: true }).first()).toBeVisible();
    }
    await expect(page.locator('img[src="/mockups/m1-phone-map.png"]')).toHaveCount(1);
    await expect(page.locator('img[src="/mockups/m2-phone-report.png"]')).toHaveCount(1);
    await expect(page.locator('img[src="/mockups/m3-laptop-shell.png"]')).toHaveCount(1);
    await expect(page.locator('figcaption').first()).toContainText('Screens captured from the live app');
  });

  test('every number uses the monospace face with tabular figures', async ({ page, request }) => {
    const res = await request.get('/api/sites?year=2025');
    const { sites } = (await res.json()) as { sites: Array<{ id: string }> };
    await page.goto(`/site/${encodeURIComponent(sites[0].id)}`);
    const figure = page.locator('.font-mono.tabular-nums').first();
    await expect(figure).toBeVisible();
    const family = await figure.evaluate((el) => getComputedStyle(el).fontFamily);
    expect(family.toLowerCase()).toContain('plex');
    const variant = await figure.evaluate((el) => getComputedStyle(el).fontVariantNumeric);
    expect(variant).toContain('tabular-nums');
  });

  test('the site page shows the release identifier with its figures', async ({ page, request }) => {
    const res = await request.get('/api/sites?year=2025');
    const { sites, release } = (await res.json()) as { sites: Array<{ id: string }>; release: string };
    await page.goto(`/site/${encodeURIComponent(sites[0].id)}`);
    await expect(page.getByText(`Release ${release}.`)).toBeVisible();
    await expect(page.getByText('Each figure shows its year. The unit is shown with each value.')).toBeVisible();
  });

  test('an unknown site identifier shows the not-found page', async ({ page }) => {
    const res = await page.goto('/site/not-a-real-site');
    expect(res!.status()).toBe(404);
    await expect(page.getByText('This page could not be found.')).toBeVisible();
  });

  test('the web app manifest is valid and names both icon sizes', async ({ request }) => {
    const res = await request.get('/manifest.webmanifest');
    expect(res.status()).toBe(200);
    const m = (await res.json()) as { name: string; start_url: string; display: string; icons: Array<{ sizes: string }> };
    expect(m.name).toBe('Soot');
    expect(m.start_url).toBe('/');
    expect(m.display).toBe('standalone');
    expect(m.icons.map((i) => i.sizes).sort()).toEqual(['192x192', '512x512']);
  });

  test('the service worker is served and carries a versioned cache', async ({ request }) => {
    const res = await request.get('/sw.js');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain('const VERSION = "soot-');
    expect(body).toContain("url.pathname.startsWith('/api/ask')");
  });

  test('the security headers are set', async ({ request }) => {
    const res = await request.get('/method');
    const headers = res.headers();
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['content-security-policy']).toContain('tiles.openfreemap.org');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });

  test('the staff area is kept out of search results', async ({ request }) => {
    const res = await request.get('/staff');
    expect(res.headers()['x-robots-tag']).toContain('noindex');
  });
});
