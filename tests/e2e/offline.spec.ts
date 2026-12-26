import { test, expect } from '@playwright/test';
import { waitForMap } from './helpers';

/**
 * Acceptance criterion 16: the service worker caches the shell, so a second
 * visit without a network still loads the application and says it is offline.
 */
test.describe('offline', () => {
  test('the shell loads from the cache and the offline notice shows', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await waitForMap(page);

    // Wait for the worker to take control, so the shell is in the cache.
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, {
      timeout: 30_000,
    });

    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('You are offline', { exact: false })).toBeVisible({
      timeout: 30_000,
    });

    await context.setOffline(false);
  });
});
