import { expect, test } from '@playwright/test';

test('the public home and catalogue are reachable', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/OpenLibrary/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  await page.goto('/catalog');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
