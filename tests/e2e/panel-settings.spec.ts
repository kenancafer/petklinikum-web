import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import { addSpecialHour, resetContent } from '../fixtures/db';
import { ADMIN_STATE } from './global-setup';

test.use({ storageState: ADMIN_STATE });

test.beforeEach(async () => {
  await resetContent();
});

test('telefon değişince ana sayfada görünür', async ({ page }) => {
  await page.goto('/yonetim/genel');
  await page.getByLabel('Görünen telefon').fill('0542 000 00 00');
  await page.getByRole('button', { name: 'Kaydet' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  await page.goto('/');
  await expect(page.getByText('0542 000 00 00').first()).toBeVisible();
});

test('hatalı telefon biçimi reddedilir, girilen değerler korunur', async ({ page }) => {
  await page.goto('/yonetim/genel');
  await page.getByLabel('Görünen telefon').fill('0542 000 00 00');
  await page.getByLabel('Telefon (uluslararası biçim)').fill('0542');
  await page.getByRole('button', { name: 'Kaydet' }).click();
  await expect(page.getByText('Telefon +90 ile başlamalı ve 12 haneli olmalı.')).toBeVisible();
  await expect(page.getByLabel('Görünen telefon')).toHaveValue('0542 000 00 00');
});

test('özel gün eklenir, sitede bildirimi çıkar', async ({ page }) => {
  await page.goto('/yonetim/saatler');
  await page.getByLabel('Başlangıç tarihi').fill('2027-06-15');
  await page.getByLabel('Bitiş tarihi').fill('2027-06-18');
  await page.getByLabel('Kapalı', { exact: true }).check();
  await page.getByLabel('Not').fill('Kurban Bayramı');
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  await expect(page.getByText('Kurban Bayramı').first()).toBeVisible();

  await page.clock.setFixedTime(new Date('2027-06-10T12:00:00+03:00'));
  await page.goto('/');
  await expect(page.getByTestId('special-notice').first()).toHaveText('15–18 Haziran: Kapalı (Kurban Bayramı)');
});

test('bitiş başlangıçtan önce olamaz', async ({ page }) => {
  await page.goto('/yonetim/saatler');
  await page.getByLabel('Başlangıç tarihi').fill('2027-06-18');
  await page.getByLabel('Bitiş tarihi').fill('2027-06-15');
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Bitiş tarihi başlangıçtan önce olamaz.')).toBeVisible();
});

test('özel gün silinir', async ({ page }) => {
  await addSpecialHour({ startDate: '2027-07-01', endDate: '2027-07-02', note: 'Silinecek gün' });
  await page.goto('/yonetim/saatler');
  await expect(page.getByText('Silinecek gün')).toBeVisible();
  await page.getByRole('button', { name: 'Sil' }).click();
  await page.getByRole('button', { name: 'Evet, sil' }).click();
  await expect(page.getByText('Silinecek gün')).toHaveCount(0);
});

test('özel gün düzenlenince "Kaydedildi" onayı görünür', async ({ page }) => {
  await addSpecialHour({ startDate: '2027-07-01', endDate: '2027-07-02', note: 'Eski not' });
  await page.goto('/yonetim/saatler');
  await page.getByRole('button', { name: 'Düzenle' }).click();
  await page.getByLabel('Not').fill('Yeni not');
  await page.getByRole('button', { name: 'Güncelle' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  await expect(page.getByText('Yeni not')).toBeVisible();
});

test('başka yerde silinmiş özel gün düzenlenirse "bulunamadı" denir', async ({ page }) => {
  await addSpecialHour({ startDate: '2027-07-01', endDate: '2027-07-02', note: 'Hayalet gün' });
  await page.goto('/yonetim/saatler');
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  await db.from('special_hours').delete().eq('note', 'Hayalet gün');
  await page.getByRole('button', { name: 'Sil' }).click();
  await page.getByRole('button', { name: 'Evet, sil' }).click();
  await expect(page.getByText('Özel gün bulunamadı. Sayfayı yenileyin.')).toBeVisible();
});

test('hatalı saat aralığı reddedilir', async ({ page }) => {
  await page.goto('/yonetim/saatler');
  await page.getByLabel('Pazartesi açılış').fill('22:00');
  await page.getByLabel('Pazartesi kapanış').fill('08:30');
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click();
  await expect(page.getByText('Kapanış saati açılıştan sonra olmalı.')).toBeVisible();

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  const { data } = await db.from('opening_hours').select('opens_at, closes_at').eq('day_of_week', 0).single();
  expect(data).toEqual({ opens_at: '08:30:00', closes_at: '22:00:00' });
});

test('haftalık saat (kapalı gün) kaydedilir', async ({ page }) => {
  await page.goto('/yonetim/saatler');
  await page.getByLabel('Pazar kapalı').check();
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Pazar kapalı')).toBeChecked();
});
