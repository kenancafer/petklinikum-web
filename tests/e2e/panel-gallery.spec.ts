import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import { addGalleryFixtures, resetContent } from '../fixtures/db';
import { ADMIN_STATE } from './global-setup';

test.use({ storageState: ADMIN_STATE });
test.describe.configure({ mode: 'serial' });

const service = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

test.beforeEach(async () => {
  await resetContent();
});

async function storageNames(): Promise<string[]> {
  const year = String(new Date().getFullYear());
  const { data } = await service.storage.from('gallery').list(year);
  return (data ?? []).map((f) => f.name);
}

test('büyük JPEG küçültülerek yüklenir ve sitede görünür', async ({ page }) => {
  await page.goto('/yonetim/galeri');
  await page.getByLabel('Fotoğraf yükle').setInputFiles('tests/fixtures/buyuk.jpg');
  await expect(page.getByTestId('gallery-item')).toHaveCount(1);
  await expect(page.getByText('Tamamlandı')).toBeVisible();
  const { data } = await service.from('gallery_images').select('width,height,storage_path').single();
  expect(Math.max(data!.width, data!.height)).toBe(2000);
  expect(data!.storage_path).toMatch(/^\d{4}\/[0-9a-f-]{36}\.webp$/);
  await expect(async () => {
    await page.goto('/');
    await expect(page.locator('#galeri img')).toHaveCount(1);
  }).toPass();
});

test('PDF reddedilir', async ({ page }) => {
  await page.goto('/yonetim/galeri');
  await page.getByLabel('Fotoğraf yükle').setInputFiles('tests/fixtures/belge.pdf');
  await expect(page.getByText('Bu dosya türü desteklenmiyor. JPG, PNG veya WebP yükleyin.')).toBeVisible();
  const { data } = await service.from('gallery_images').select('id');
  expect(data).toEqual([]);
});

test('biri başarısız olsa da diğeri yüklenir', async ({ page }) => {
  await page.goto('/yonetim/galeri');
  await page.getByLabel('Fotoğraf yükle').setInputFiles(['tests/fixtures/belge.pdf', 'tests/fixtures/buyuk.jpg']);
  await expect(page.getByText('Bu dosya türü desteklenmiyor. JPG, PNG veya WebP yükleyin.')).toBeVisible();
  await expect(page.getByTestId('gallery-item')).toHaveCount(1);
});

test('açıklama kaydedilir', async ({ page }) => {
  await addGalleryFixtures(1);
  await page.goto('/yonetim/galeri');
  await page.getByLabel('Fotoğraf açıklaması (1. fotoğraf)').fill('Bekleme salonu');
  await page.getByRole('button', { name: 'Açıklamayı kaydet' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  const { data } = await service.from('gallery_images').select('alt_text').single();
  expect(data!.alt_text).toBe('Bekleme salonu');
});

test('klavye ile sıralama kaydedilir', async ({ page }) => {
  await addGalleryFixtures(3);
  await page.goto('/yonetim/galeri');
  const handle = page.getByRole('button', { name: '"Örnek kare 1" sırasını değiştir' });
  await handle.focus();
  await page.keyboard.press('Space');
  await expect(handle).toHaveAttribute('aria-pressed', 'true');
  // dnd-kit ölçümleri etkinleşmeden basılan ok yok sayılabilir; tekrar dene.
  await expect(async () => {
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText('1. fotoğraf, 2. fotoğraf konumuna taşındı.')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await page.keyboard.press('Space');
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  const { data } = await service.from('gallery_images').select('alt_text').order('sort_order');
  expect(data!.map((r) => r.alt_text)).toEqual(['Örnek kare 2', 'Örnek kare 1', 'Örnek kare 3']);
});

test('silme storage nesnesini de siler', async ({ page }) => {
  await page.goto('/yonetim/galeri');
  await page.getByLabel('Fotoğraf yükle').setInputFiles('tests/fixtures/buyuk.jpg');
  await expect(page.getByTestId('gallery-item')).toHaveCount(1);
  expect(await storageNames()).toHaveLength(1);
  await page.getByRole('button', { name: '1. fotoğrafı sil' }).click();
  await page.getByRole('button', { name: 'Evet, sil' }).click();
  await expect(page.getByTestId('gallery-item')).toHaveCount(0);
  const { data } = await service.from('gallery_images').select('id');
  expect(data).toEqual([]);
  expect(await storageNames()).toEqual([]);
});
