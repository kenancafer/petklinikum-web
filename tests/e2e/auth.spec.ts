import { test, expect } from '@playwright/test';
import { anonClient } from '../fixtures/db';

test('girişsiz panel → giriş sayfası', async ({ page }) => {
  await page.goto('/yonetim/hizmetler');
  await expect(page).toHaveURL(/\/yonetim\/giris$/);
});

test('hatalı şifre Türkçe hata', async ({ page }) => {
  await page.goto('/yonetim/giris');
  await page.getByLabel('E-posta').fill(process.env.TEST_ADMIN_EMAIL!);
  await page.getByLabel('Şifre').fill('yanlis-sifre');
  await page.getByRole('button', { name: 'Giriş Yap' }).click();
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveText('E-posta veya şifre hatalı.');
  await expect(page.getByLabel('E-posta')).toHaveValue(process.env.TEST_ADMIN_EMAIL!);
  await expect(page.getByLabel('Şifre')).toHaveValue('');
});

test('başarılı giriş ve çıkış', async ({ page }) => {
  await page.goto('/yonetim/giris');
  await page.getByLabel('E-posta').fill(process.env.TEST_ADMIN_EMAIL!);
  await page.getByLabel('Şifre').fill(process.env.TEST_ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Giriş Yap' }).click();
  await expect(page).toHaveURL(/\/yonetim\/genel$/);
  await page.getByRole('button', { name: 'Çıkış' }).click();
  await expect(page).toHaveURL(/\/yonetim\/giris$/);
});

test('kayıt kapalı', async () => {
  const { error } = await anonClient().auth.signUp({ email: 'yeni@ornek.test', password: 'Test-12345' });
  expect(error).not.toBeNull();
});
