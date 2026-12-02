import { expect, test, type Page } from '@playwright/test';

const qi = async (page: Page) => Number(await page.getByTestId('qi-amount').getAttribute('data-value'));
const owned = (page: Page) => page.getByTestId('owned-breathing-method');

test('play, persist, export, reset, import', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('./');
  await expect(page.getByTestId('meditate')).toBeVisible();

  // Meditate until we can afford the first technique.
  for (let i = 0; i < 12; i++) await page.getByTestId('meditate').click();
  expect(await qi(page)).toBeGreaterThanOrEqual(10);

  // Buy a technique; passive Qi starts flowing.
  await page.getByTestId('buy-breathing-method').click();
  await expect(owned(page)).toHaveText('1');
  await expect(page.getByTestId('qi-rate')).not.toHaveText('+0 / sec');

  // Reload: progress persists (saved shortly after the purchase).
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(owned(page)).toHaveText('1');
  const qiAfterReload = await qi(page);
  expect(qiAfterReload).toBeGreaterThan(0);

  // Export.
  await page.getByTestId('tab-settings').click();
  await page.getByTestId('export-generate').click();
  const saveString = await page.getByTestId('export-text').inputValue();
  expect(saveString).toMatch(/^QI1:/);

  // Hard reset requires the typed confirmation.
  await expect(page.getByTestId('reset-submit')).toBeDisabled();
  await page.getByTestId('reset-input').fill('ascend');
  await page.getByTestId('reset-submit').click();
  await page.getByTestId('tab-techniques').click();
  await expect(owned(page)).toHaveText('0');
  expect(await qi(page)).toBeLessThan(1);

  // Import restores the exported journey.
  await page.getByTestId('tab-settings').click();
  await page.getByTestId('import-text').fill(saveString);
  await page.getByTestId('import-submit').click();
  await page.getByTestId('import-confirm').click();
  await page.getByTestId('tab-techniques').click();
  await expect(owned(page)).toHaveText('1');

  // …and the imported save is what survives a reload.
  await page.reload();
  await expect(owned(page)).toHaveText('1');

  expect(errors).toEqual([]);
});

test('rejects a bad import without touching progress', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('meditate').click();
  await page.getByTestId('tab-settings').click();
  await page.getByTestId('import-text').fill('QI1:not-a-real-save.123');
  await page.getByTestId('import-submit').click();
  await expect(page.getByRole('status')).toContainText(/damaged|altered|look like/i);
  await expect(page.getByTestId('import-confirm')).toHaveCount(0);
});
