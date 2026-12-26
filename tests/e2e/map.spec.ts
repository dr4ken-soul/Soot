import { test, expect } from '@playwright/test';
import { waitForMap, firstSiteId } from './helpers';

test.describe('map screen', () => {
  test('opens on the map with the headline, the supporting line and the freshness line', async ({ page }, testInfo) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Where gas is burned, month by month' })).toBeVisible();
    await expect(page.getByText('Data covers January 2012 to December 2025.')).toBeVisible();
    if (testInfo.project.name === 'desktop') {
      await expect(
        page.getByText('Satellite estimates of flaring at sites worldwide, from 2012 to 2025.'),
      ).toBeVisible();
    }
    await waitForMap(page);
  });

  test('shows the logo as the supplied symbol with no wordmark beside it', async ({ page }) => {
    await page.goto('/');
    const logo = page.getByRole('img', { name: 'Soot' }).first();
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('src', '/icons/soot-icon-192.png');
    const home = page.getByRole('link', { name: 'Soot home' });
    await expect(home).toHaveText('');
  });

  test('the basemap attribution is visible on the map', async ({ page }) => {
    await page.goto('/');
    await waitForMap(page);
    await expect(page.locator('.maplibregl-ctrl-attrib')).toContainText('OpenFreeMap');
    await expect(page.locator('.maplibregl-ctrl-attrib')).toContainText('OpenStreetMap');
  });

  test('the zoom controls and the year select are reachable and meet the touch target size', async ({ page }) => {
    await page.goto('/');
    await waitForMap(page);
    for (const name of ['Zoom in', 'Zoom out', 'Reset view']) {
      const button = page.getByRole('button', { name });
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    await expect(page.getByRole('combobox', { name: 'Year' })).toBeVisible();
  });

  test('the hidden site list reaches every site of the selected year', async ({ page, request }) => {
    const res = await request.get('/api/sites?year=2025');
    const { sites } = (await res.json()) as { sites: Array<{ id: string }> };
    await page.goto('/');
    await waitForMap(page);
    const list = page.getByRole('list', { name: 'Sites for 2025' }).first();
    await expect(list).toBeAttached();
    const count = await list.getByRole('button').count();
    expect(count).toBe(sites.length);
  });

  test('the page does not scroll sideways at the minimum width', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'phone breakpoint only');
    await page.goto('/');
    await waitForMap(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('selecting a site from the hidden list shows its figures', async ({ page }, testInfo) => {
    await page.goto('/');
    await waitForMap(page);
    // The list is visually hidden and reached by keyboard, so Enter selects it (section 8.1).
    const entry = page.getByRole('list', { name: 'Sites for 2025' }).first().getByRole('button').first();
    await entry.focus();
    await entry.press('Enter');
    if (testInfo.project.name === 'phone') {
      await page.waitForURL(/\/site\//, { timeout: 20_000 });
      await expect(page.getByRole('link', { name: 'Back to map' })).toBeVisible();
    } else {
      // Scope to the reading rail: polling the whole page would walk the full hidden site list.
      await page.waitForURL(/[?&]site=/, { timeout: 20_000 });
      const rail = page.locator('aside').first();
      // The map camera move and the full hidden site list keep the main thread
      // busy for a moment after the selection, so the rail is given longer.
      await expect
        .poll(async () => (await rail.innerText()).includes('Estimated volume by year, from satellite detections.'), {
          timeout: 30_000,
          intervals: [1000, 2000, 2000, 3000, 3000, 5000, 5000, 5000],
        })
        .toBe(true);
      await expect(rail.getByRole('img', { name: /peak year|no figures/ })).toBeVisible();
    }
  });

  test('a refresh restores the selected site, year and panel', async ({ page, request }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'the rail restores on desktop');
    const id = await firstSiteId(request, 2024);
    await page.goto(`/?site=${encodeURIComponent(id)}&year=2024&panel=site`);
    await waitForMap(page);
    await expect(page.getByRole('combobox', { name: 'Year' })).toHaveValue('2024');
    await expect(
      page.locator('aside').first().getByText('Estimated volume by year, from satellite detections.'),
    ).toBeVisible();
  });
});
