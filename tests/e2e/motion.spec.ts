import { test, expect } from '@playwright/test';
import { waitForMap, firstSiteId } from './helpers';

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the map and the rail keep every state with motion reduced', async ({ page, request }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'the rail is a desktop pattern');
    const id = await firstSiteId(request);
    await page.goto(`/?site=${encodeURIComponent(id)}&year=2025`);
    await waitForMap(page);
    await expect(page.getByText('Estimated volume by year, from satellite detections.')).toBeVisible();
    // The chart path is drawn at its final state, with no dash offset left to run.
    const offset = await page.locator('svg[role="img"] path[data-series="volume"]').first().evaluate(
      (el) => getComputedStyle(el).strokeDashoffset,
    );
    expect(['none', '0px', 'auto', '']).toContain(offset);
  });

  test('the headline keeps its entrance state with motion reduced', async ({ page }) => {
    await page.goto('/');
    const heading = page.getByRole('heading', { name: 'Where gas is burned, month by month' });
    await expect(heading).toBeVisible();
    const opacity = await heading.evaluate((el) => getComputedStyle(el).opacity);
    expect(Number(opacity)).toBeGreaterThan(0.9);
  });
});
