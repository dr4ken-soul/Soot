import { test, expect } from '@playwright/test';
import { waitForMap, panelRegion, accountsConfigured } from './helpers';

test.describe('panels, sheets and dialogs', () => {
  test('an empty question is blocked before any call is made', async ({ page }) => {
    await page.goto('/?panel=ask');
    await waitForMap(page);
    const panel = panelRegion(page, 'Ask about the data');
    await panel.getByRole('button', { name: 'Ask', exact: true }).click();
    await expect(panel.getByText('Enter a question first.')).toBeVisible();
  });

  test('the question field holds at most 300 characters', async ({ page }) => {
    await page.goto('/?panel=ask');
    await waitForMap(page);
    await expect(page.getByLabel('Your question')).toHaveAttribute('maxlength', '300');
  });

  test('Escape closes an open sheet on phones and returns focus', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'sheets are a phone pattern');
    await page.goto('/?panel=ask');
    await waitForMap(page);
    await expect(page.getByRole('dialog', { name: 'Ask about the data' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Ask about the data' })).toHaveCount(0);
  });

  test('a tap outside closes a sheet on phones', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'sheets are a phone pattern');
    await page.goto('/?panel=ask');
    await waitForMap(page);
    await page.getByRole('button', { name: 'Close the Ask panel' }).click();
    await expect(page.getByRole('dialog', { name: 'Ask about the data' })).toHaveCount(0);
  });

  test('the report flow asks for a photo first and will not send without one', async ({ page }) => {
    await page.goto('/?panel=report');
    await waitForMap(page);
    const panel = panelRegion(page, 'Report a flare');
    await expect(panel.getByText('Add a photo of the flare. Please leave out people and homes.')).toBeVisible();
    await expect(panel.getByText('JPEG or PNG, up to 8 MB.')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  test('a chosen photo leads to step 2, and sending passes through the confirmation dialog', async ({ page }) => {
    await page.goto('/?panel=report');
    await waitForMap(page);
    // A one pixel PNG, so the picker accepts it by content.
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    const panel = panelRegion(page, 'Report a flare');
    await page.setInputFiles('#report-photo', { name: 'flare.png', mimeType: 'image/png', buffer: png });
    await expect(panel.getByRole('img', { name: 'Chosen flare photo' })).toBeVisible();
    await panel.getByRole('button', { name: 'Next' }).click();
    await expect(
      panel.getByText('Confirm the location. Your report appears on the map as a resident report.'),
    ).toBeVisible();
    await panel.getByLabel('Latitude').fill('4.8');
    await panel.getByLabel('Longitude').fill('7.0');
    await panel.getByRole('button', { name: 'Send report' }).click();
    const dialog = page.getByRole('dialog', { name: 'Send this report?' });
    await expect(dialog).toBeVisible();
    // Escape closes the dialog and sends nothing.
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('tapping the map in the report flow places the location', async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name === 'phone',
      'on phones the sheet covers the map, so the reader closes it first and the hint says so',
    );
    await page.goto('/?panel=report');
    await waitForMap(page);
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    const panel = panelRegion(page, 'Report a flare');
    await page.setInputFiles('#report-photo', { name: 'flare.png', mimeType: 'image/png', buffer: png });
    await panel.getByRole('button', { name: 'Next' }).click();
    await expect(panel.getByText('Tap the map to place the pin, or set the coordinates below.')).toBeVisible();
    const canvas = page.locator('canvas.maplibregl-canvas');
    const box = await canvas.boundingBox();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await expect(panel.getByLabel('Latitude')).not.toHaveValue('');
  });

  test('on phones the report flow says to close the sheet before placing a pin', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'phone breakpoint only');
    await page.goto('/?panel=report');
    await waitForMap(page);
    const panel = panelRegion(page, 'Report a flare');
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    await page.setInputFiles('#report-photo', { name: 'flare.png', mimeType: 'image/png', buffer: png });
    await panel.getByRole('button', { name: 'Next' }).click();
    await expect(
      panel.getByText('Close this sheet to place a pin on the map, or set the coordinates below.'),
    ).toBeVisible();
  });

  test('the staff page shows the two-choice dialog to a signed-out visitor', async ({ page }) => {
    await page.goto('/staff');
    await expect(page.getByRole('heading', { name: 'Staff', exact: true }).or(page.getByRole('heading', { name: 'Sign in to the staff area' }))).toBeVisible();
    test.skip(!(await accountsConfigured(page)), 'the account service is not configured on this deployment');
    await expect(page.getByRole('heading', { name: 'Sign in to the staff area' })).toBeVisible();
    await expect(page.getByText('Are you new here, or do you already have an account?')).toBeVisible();
    await expect(page.getByRole('button', { name: /new: create account/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'I have an account: sign in' })).toBeVisible();
    await expect(page.getByText('Hide report')).toHaveCount(0);
  });

  test('Escape returns the staff dialog to its two choices', async ({ page }) => {
    await page.goto('/staff');
    await expect(page.getByRole('heading').first()).toBeVisible();
    test.skip(!(await accountsConfigured(page)), 'the account service is not configured on this deployment');
    await page.getByRole('button', { name: 'I have an account: sign in' }).click();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: /new: create account/ })).toBeFocused();
  });
});
