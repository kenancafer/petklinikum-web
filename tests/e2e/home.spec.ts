import { expect, test } from '@playwright/test';
import { addGalleryFixtures, resetContent } from '../fixtures/db';

test.beforeEach(async () => {
  await resetContent();
});

test('ana eylemler', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Hemen Ara' }).first()).toHaveAttribute('href', 'tel:+905428386283');
  await expect(page.getByRole('link', { name: 'Yol Tarifi Al' }).first()).toHaveAttribute('href', 'https://maps.app.goo.gl/CwjxFgQWugqDgszC6');
});

test('3 grup, 11 hizmet', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#hizmetler [data-group]')).toHaveText(['Tedavi', 'Teşhis', 'Bakım ve Konaklama']);
  await expect(page.locator('#hizmetler [data-service]')).toHaveCount(11);
});

test('iletişim: adres, saat tablosu, sosyal', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#iletisim')).toContainText('Baki Sk. No:10');
  await expect(page.locator('#iletisim tbody tr')).toHaveCount(7);
  await expect(page.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/petklinikum/');
});

test('galeri boşsa bölüm ve menü bağlantısı yok', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#galeri')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Galeri' })).toHaveCount(0);
});

test('galeri görüntüleyici', async ({ page }) => {
  await addGalleryFixtures(2);
  await page.goto('/');
  await page.locator('#galeri img').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog')).toContainText('2 / 2');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('robots paneli engeller', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /yonetim');
});
