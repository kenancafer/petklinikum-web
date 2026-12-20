import { expect, test } from '@playwright/test';
import { resetContent } from '../fixtures/db';

test.beforeEach(async () => {
  await resetContent();
});

test.describe('azaltılmış hareket', () => {
  test.use({ reducedMotion: 'reduce' });
  test('statik pati, canvas yok', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('paw-fallback')).toBeVisible();
    await expect(page.locator('[data-slot="particles"] canvas')).toHaveCount(0);
  });
});

test('butonlar efekt yüklenmeden tıklanabilir', async ({ page }) => {
  await page.route('**/*particleScene*', (r) => new Promise((res) => setTimeout(() => res(r.continue()), 5000)));
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Hemen Ara' }).first()).toBeVisible({ timeout: 1500 });
});

test('masaüstünde canvas oluşur', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-slot="particles"] canvas')).toBeVisible({ timeout: 5000 });
});
