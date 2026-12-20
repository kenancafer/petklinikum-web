import { createClient } from '@supabase/supabase-js';
import { expect, test, type Page } from '@playwright/test';
import { resetContent } from '../fixtures/db';
import { ADMIN_STATE } from './global-setup';

test.use({ storageState: ADMIN_STATE });

test.beforeEach(async () => {
  await resetContent();
});

async function fill(page: Page, v: { message: string; start: string; end: string; label?: string; url?: string }) {
  await page.getByLabel('Duyuru metni').fill(v.message);
  await page.getByLabel('Başlangıç', { exact: false }).fill(v.start);
  await page.getByLabel('Bitiş', { exact: false }).fill(v.end);
  await page.getByLabel('Buton yazısı').fill(v.label ?? '');
  await page.getByLabel('Buton bağlantısı').fill(v.url ?? '');
}

test('oluşturulan duyuru, zamanı gelince sitede', async ({ page }) => {
  await page.goto('/yonetim/duyurular');
  await fill(page, { message: 'Bayramda 10:00–18:00 açığız', start: '2027-06-15T00:00', end: '2027-06-19T00:00' });
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  const row = page.getByRole('listitem').filter({ hasText: 'Bayramda 10:00–18:00 açığız' });
  await expect(row.getByText('Planlandı')).toBeVisible();

  await page.clock.setFixedTime(new Date('2027-06-16T12:00:00+03:00'));
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Duyuru' })).toContainText('Bayramda 10:00–18:00 açığız');
});

test('çakışma uyarısı', async ({ page }) => {
  await page.goto('/yonetim/duyurular');
  await fill(page, { message: 'Birinci duyuru', start: '2027-06-15T00:00', end: '2027-06-19T00:00' });
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  await fill(page, { message: 'İkinci duyuru', start: '2027-06-17T00:00', end: '2027-06-20T00:00' });
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Bu tarihlerde başka bir duyuru da var; sitede başlangıcı en yeni olan gösterilir.')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Birinci duyuru' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'İkinci duyuru' })).toBeVisible();
});

test('hatalı giriş reddedilir, değerler korunur', async ({ page }) => {
  await page.goto('/yonetim/duyurular');
  await fill(page, { message: 'Hatalı duyuru', start: '2027-06-15T00:00', end: '2027-06-14T00:00', label: 'Tıkla', url: 'javascript:alert(1)' });
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Bitiş, başlangıçtan sonra olmalı.')).toBeVisible();
  await expect(page.getByText('Bağlantı https:// veya tel: ile başlamalı.')).toBeVisible();
  await expect(page.getByLabel('Duyuru metni')).toHaveValue('Hatalı duyuru');
  await fill(page, { message: 'Yarım', start: '2027-06-15T00:00', end: '2027-06-16T00:00', label: 'Ara' });
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Buton için hem yazı hem bağlantı girin.')).toBeVisible();
});

test('duyuru düzenlenir ve silinir', async ({ page }) => {
  await page.goto('/yonetim/duyurular');
  await fill(page, { message: 'Düzenlenecek duyuru', start: '2027-06-15T00:00', end: '2027-06-19T00:00' });
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Düzenle' }).click();
  await expect(page.getByLabel('Başlangıç', { exact: false })).toHaveValue('2027-06-15T00:00');
  await page.getByLabel('Duyuru metni').fill('Düzenlenmiş duyuru');
  await page.getByRole('button', { name: 'Güncelle' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Düzenlenmiş duyuru' })).toBeVisible();
  await expect(page.getByText('Düzenlenecek duyuru')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sil' }).click();
  await page.getByRole('button', { name: 'Evet, sil' }).click();
  await expect(page.getByText('Düzenlenmiş duyuru')).toHaveCount(0);
});

async function createOne(page: Page, message: string) {
  await page.goto('/yonetim/duyurular');
  await fill(page, { message, start: '2027-06-15T00:00', end: '2027-06-19T00:00' });
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
}

test('oluşturduktan sonra silince görünen mesaj silme sonucudur', async ({ page }) => {
  await createOne(page, 'Silinecek duyuru');
  await page.getByRole('button', { name: 'Sil' }).click();
  await page.getByRole('button', { name: 'Evet, sil' }).click();
  await expect(page.getByText('Silinecek duyuru')).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveCount(1);
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
});

test('başarısız silme hata gösterir, eski "Kaydedildi." kalmaz', async ({ page }) => {
  await createOne(page, 'Başkası silecek');
  // Satır, panel açıkken başka yerden silinir.
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  await db.from('announcements').delete().eq('message', 'Başkası silecek');
  await page.getByRole('button', { name: 'Sil' }).click();
  await page.getByRole('button', { name: 'Evet, sil' }).click();
  await expect(page.getByText('Duyuru bulunamadı. Sayfayı yenileyin.')).toBeVisible();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toHaveCount(0);
});
