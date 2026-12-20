import { expect, test } from '@playwright/test';
import { resetContent } from '../fixtures/db';
import { ADMIN_STATE } from './global-setup';

test.use({ storageState: ADMIN_STATE });

test.beforeEach(async () => {
  await resetContent();
});

test('Pet Kuaför gizlenir ve tekrar gösterilir', async ({ page }) => {
  await page.goto('/yonetim/hizmetler');
  const toggle = page.getByRole('switch', { name: '"Pet Kuaför" sitede görünsün' });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  await expect(page.getByText('Gizli', { exact: true })).toBeVisible();

  await expect(async () => {
    await page.goto('/');
    await expect(page.locator('#hizmetler [data-service]')).toHaveCount(10);
  }).toPass();

  await page.goto('/yonetim/hizmetler');
  await page.getByRole('switch', { name: '"Pet Kuaför" sitede görünsün' }).click();
  await expect(page.getByRole('switch', { name: '"Pet Kuaför" sitede görünsün' })).toBeChecked();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  await expect(async () => {
    await page.goto('/');
    await expect(page.locator('#hizmetler [data-service]')).toHaveCount(11);
  }).toPass();
});

test('yeni hizmet Tedavi grubunun sonuna eklenir', async ({ page }) => {
  await page.goto('/yonetim/hizmetler');
  await page.getByLabel('Başlık').fill('Diş Bakımı');
  await page.getByLabel('Açıklama').fill('Diş taşı temizliği ve ağız sağlığı kontrolü.');
  await page.getByLabel('Grup').selectOption({ label: 'Tedavi' });
  await page.getByRole('radio', { name: 'Kalp atışı' }).check({ force: true });
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();

  await page.goto('/');
  const tedavi = page.locator('#hizmetler > div').filter({ has: page.getByRole('heading', { name: 'Tedavi', exact: true }) });
  await expect(tedavi.locator('[data-service]').last().locator('h4')).toHaveText('Diş Bakımı');
  await expect(tedavi.locator('[data-service]')).toHaveCount(6);
});

test('hatalı hizmet reddedilir, değerler korunur', async ({ page }) => {
  await page.goto('/yonetim/hizmetler');
  await page.getByLabel('Başlık').fill('D');
  await page.getByLabel('Açıklama').fill('Kısa açıklama burada.');
  await page.getByRole('button', { name: 'Ekle' }).click();
  await expect(page.getByText('Başlık en az 2 karakter olmalı.')).toBeVisible();
  await expect(page.getByText('Bir ikon seçin.')).toBeVisible();
  await expect(page.getByLabel('Açıklama')).toHaveValue('Kısa açıklama burada.');
});

test('hizmet düzenlenir', async ({ page }) => {
  await page.goto('/yonetim/hizmetler');
  await page.getByRole('button', { name: '"Aşılama" düzenle' }).click();
  await page.getByLabel('Başlık').fill('Aşı Takvimi');
  await page.getByRole('button', { name: 'Güncelle' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  await expect(async () => {
    await page.goto('/');
    await expect(page.locator('#hizmetler [data-service] h4', { hasText: 'Aşı Takvimi' })).toHaveCount(1);
  }).toPass();
});

test('hizmet silinir', async ({ page }) => {
  await page.goto('/yonetim/hizmetler');
  await page.getByRole('button', { name: '"Evde Sağlık" sil' }).click();
  await expect(page.getByText('"Evde Sağlık" silinsin mi? Bu işlem geri alınamaz.')).toBeVisible();
  await page.getByRole('button', { name: 'Evet, sil' }).click();
  await expect(page.getByRole('switch', { name: '"Evde Sağlık" sitede görünsün' })).toHaveCount(0);
  await expect(async () => {
    await page.goto('/');
    await expect(page.locator('#hizmetler [data-service]')).toHaveCount(10);
  }).toPass();
});

test('Röntgen klavyeyle bir yukarı taşınır', async ({ page }) => {
  await page.goto('/yonetim/hizmetler');
  const handle = page.getByRole('button', { name: '"Röntgen" sırasını değiştir' });
  await handle.focus();
  await page.keyboard.press('Space');
  await expect(handle).toHaveAttribute('aria-pressed', 'true');
  // dnd-kit klavye dinleyicisi ve ölçümler etkinleşmeden basılan ok yok sayılabilir; tekrar dene (en üstte ikinci basış etkisiz).
  await expect(async () => {
    await page.keyboard.press('ArrowUp');
    await expect(page.getByText('"Röntgen", "Ultrason" konumuna taşındı.')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await page.keyboard.press('Space');
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();

  await expect(async () => {
    await page.goto('/');
    const tesis = page.locator('#hizmetler > div').filter({ has: page.getByRole('heading', { name: 'Teşhis', exact: true }) });
    await expect(tesis.locator('[data-service] h4')).toHaveText(['Röntgen', 'Ultrason', 'Laboratuvar']);
  }).toPass();
});
