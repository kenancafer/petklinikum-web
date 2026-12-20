import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';

function admin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function resetLink(to: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const list = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent('to:' + to)}`)).json();
    const id = list.messages?.[0]?.ID;
    if (id) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
      const m = /href="([^"]*\/yonetim\/yeni-sifre\?token_hash=[^"]*)"/.exec(msg.HTML ?? '');
      if (m) return m[1].replace(/&amp;/g, '&');
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('sıfırlama e-postası gelmedi');
}

test('şifre sıfırlama: e-posta → yeni şifre → yeni şifreyle giriş', async ({ page }, info) => {
  test.skip(info.project.name !== 'Desktop Chrome', 'tek kullanıcı; bir projede çalışır');
  const email = `sifirla-${Date.now()}@petklinikum.test`;
  const oldPw = 'Eski-Sifre-12345';
  const newPw = 'Yeni-Sifre-67890';
  const db = admin();
  const created = await db.auth.admin.createUser({ email, password: oldPw, email_confirm: true });
  expect(created.error).toBeNull();
  try {
    await page.goto('/yonetim/giris');
    await page.getByRole('link', { name: 'Şifremi unuttum' }).click();
    await page.waitForLoadState('networkidle');
    await page.getByLabel('E-posta').fill(email);
    await page.getByRole('button', { name: 'Bağlantı Gönder' }).click();
    await expect(page.getByRole('status')).toContainText('gönderildi');

    await page.goto(await resetLink(email));
    await expect(page).toHaveURL(/\/yonetim\/yeni-sifre/);
    await page.getByLabel('Yeni şifre', { exact: true }).fill(newPw);
    await page.getByLabel('Yeni şifre (tekrar)').fill(newPw);
    await page.getByRole('button', { name: 'Şifreyi Güncelle' }).click();
    await expect(page.getByText('Şifreniz güncellendi.')).toBeVisible();

    await page.context().clearCookies();
    await page.goto('/yonetim/giris');
    await page.getByLabel('E-posta').fill(email);
    await page.getByLabel('Şifre').fill(newPw);
    await page.getByRole('button', { name: 'Giriş Yap' }).click();
    await expect(page).toHaveURL(/\/yonetim\/genel$/);
  } finally {
    if (created.data.user) await db.auth.admin.deleteUser(created.data.user.id);
  }
});
