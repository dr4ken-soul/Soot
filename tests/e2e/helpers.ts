import type { Page, APIRequestContext } from '@playwright/test';

/**
 * Reads one real site identifier from the figures API, so a test never hard
 * codes an identifier that a new release could change.
 * @param {APIRequestContext} request The Playwright request context.
 * @param {number} [year] The year to read.
 * @returns {Promise<string>} A site identifier.
 */
export async function firstSiteId(request: APIRequestContext, year = 2025): Promise<string> {
  const res = await request.get(`/api/sites?year=${year}`);
  const body = (await res.json()) as { sites: Array<{ id: string }> };
  return body.sites[0].id;
}

/**
 * Waits for the map canvas to be drawn, or for the outline fallback notice.
 * The basemap is a third-party service, so a test must not depend on its tiles.
 * @param {Page} page The page under test.
 * @returns {Promise<void>}
 */
export async function waitForMap(page: Page): Promise<void> {
  await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 30_000 });
}

/**
 * The region that holds the active panel: the reading rail on desktop, the
 * sheet on phones.
 * @param {Page} page The page under test.
 * @param {string} name The sheet's accessible name on phones.
 * @returns {import('@playwright/test').Locator} The panel region.
 */
export function panelRegion(page: Page, name: string) {
  return page.locator(`aside, [role="dialog"][aria-label="${name}"]`).first();
}

/**
 * Whether the staff page can show the account dialog. Without Supabase keys the
 * deployment reports that the account service is not configured, and the account
 * gates can only be proved where the project is configured.
 * @param {Page} page A page already at /staff.
 * @returns {Promise<boolean>} True when the account service is configured.
 */
export async function accountsConfigured(page: Page): Promise<boolean> {
  const notice = page.getByText('The account service is not configured on this deployment.');
  return (await notice.count()) === 0;
}

/** Every route the accessibility scan covers. */
export const ROUTES = ['/', '/method', '/report', '/staff', '/reset-password'];
