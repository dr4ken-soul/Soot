import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ROUTES, firstSiteId } from './helpers';

test.describe('accessibility', () => {
  for (const route of ROUTES) {
    test(`axe finds no violations on ${route}`, async ({ page, browserName }, testInfo) => {
      // The map page carries the full hidden site list, so its scan is slow.
      test.setTimeout(route === '/' ? 600_000 : 60_000);
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      // Let the client shell settle before scanning.
      await page.waitForTimeout(1500);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`),
        JSON.stringify(results.violations.map((v) => ({ id: v.id, help: v.help, nodes: v.nodes.map((n) => n.html) })), null, 2),
      ).toEqual([]);
      expect(errors, errors.join('\n')).toEqual([]);
      void browserName;
      void testInfo;
    });
  }

  test('axe finds no violations on a site page', async ({ page, request }) => {
    const id = await firstSiteId(request);
    await page.goto(`/site/${encodeURIComponent(id)}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`),
      JSON.stringify(results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.html) })), null, 2),
    ).toEqual([]);
  });

  test('the document language is British English and no interface text uses an em dash', async ({ page }) => {
    for (const route of [...ROUTES, '/']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
      const text = (await page.locator('body').innerText()) || '';
      expect(text.includes('\u2014'), `em dash on ${route}`).toBe(false);
    }
  });
});
