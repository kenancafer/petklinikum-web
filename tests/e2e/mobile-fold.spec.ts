import { expect, test } from '@playwright/test';
import { addAnnouncement, resetContent } from '../fixtures/db';

// 375×667 (iPhone SE sınıfı) telefonda iki arama düğmesi de ilk ekranda olmalı.
test.use({ viewport: { width: 375, height: 667 } });

const DAY = 24 * 3600 * 1000;

test.beforeEach(async () => {
  await resetContent();
});

async function expectCtasInFirstScreen(page: import('@playwright/test').Page) {
  await expect(page.getByRole('link', { name: 'Hemen Ara' }).first()).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: 'Yol Tarifi Al' }).first()).toBeInViewport({ ratio: 1 });
}

test('duyuru yokken iki CTA da ilk ekranda', async ({ page }) => {
  await page.goto('/');
  await expectCtasInFirstScreen(page);
});

test.describe('aktif duyuru ile', () => {
  test.beforeEach(async () => {
    const now = Date.now();
    await addAnnouncement({
      message: 'Bu hafta sonu açığız, randevusuz muayene kabul ediyoruz.',
      startsAt: new Date(now - DAY).toISOString(),
      endsAt: new Date(now + DAY).toISOString(),
      buttonLabel: 'Hemen ara',
      buttonUrl: 'tel:+905428386283',
    });
  });

  test('iki CTA da ilk ekranda', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'Duyuru' })).toBeVisible();
    await expectCtasInFirstScreen(page);
  });

  test('duyuru sunucudan gelir, hidrasyonda düzen kaymaz', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 667 }, baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'Duyuru' })).toBeVisible();
    await ctx.close();
  });
});
