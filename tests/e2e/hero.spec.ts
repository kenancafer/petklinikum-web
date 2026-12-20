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
  // Üretim derlemesinde parçık dosya adları karma olur; Three.js içeren parçayı gövdesinden tanıyıp geciktiririz.
  let delayed = false;
  await page.route('**/_next/static/chunks/**', async (route) => {
    try {
      const res = await route.fetch();
      const body = await res.body();
      if (body.includes('WebGLRenderer')) {
        delayed = true;
        await new Promise((r) => setTimeout(r, 6000));
      }
      await route.fulfill({ response: res, body });
    } catch {
      /* sayfa kapanırken yarım kalan istek */
    }
  });
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Hemen Ara' }).first()).toBeVisible({ timeout: 1500 });
  await expect(page.getByRole('link', { name: 'Yol Tarifi Al' }).first()).toBeVisible();
  // <canvas> yer tutucu olarak hemen vardır; sahne kurulunca WebGLRenderer boyutunu değiştirir.
  // Parça tutulduğu için tuval hâlâ varsayılan 300×150'dir ve Three.js parçası gerçekten geciktirilmiştir.
  await expect(page.locator('[data-slot="particles"] canvas')).toHaveJSProperty('width', 300);
  await expect.poll(() => delayed, { timeout: 4000 }).toBe(true);
  // Gecikme bitince efekt yine de kurulur (kademeli yükleme bozulmaz).
  await expect.poll(() => page.locator('[data-slot="particles"] canvas').evaluate((c: HTMLCanvasElement) => c.width), { timeout: 12000 }).not.toBe(300);
});

test('masaüstünde canvas oluşur', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-slot="particles"] canvas')).toBeVisible({ timeout: 5000 });
});
