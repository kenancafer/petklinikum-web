import fs from 'node:fs';
import path from 'node:path';
import { loadEnvConfig } from '@next/env';
import { chromium } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { resetContent } from '../fixtures/db';

export const ADMIN_STATE = path.join(process.cwd(), 'tests/e2e/.auth/admin.json');

async function ensureAdmin(email: string, password: string) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(`kullanıcı listesi: ${error.message}`);
  const existing = data.users.find((u) => u.email === email);
  if (existing) {
    // Şifre .env ile aynı kalsın.
    const r = await db.auth.admin.updateUserById(existing.id, { password, email_confirm: true });
    if (r.error) throw new Error(`test yöneticisi güncellenemedi: ${r.error.message}`);
    return;
  }
  const r = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (r.error) throw new Error(`test yöneticisi oluşturulamadı: ${r.error.message}`);
}

export default async function globalSetup() {
  loadEnvConfig(process.cwd());
  await resetContent();

  const email = process.env.TEST_ADMIN_EMAIL;
  const password = process.env.TEST_ADMIN_PASSWORD;
  if (!email || !password) throw new Error('TEST_ADMIN_EMAIL ve TEST_ADMIN_PASSWORD tanımlı olmalı (.env.test.local)');
  await ensureAdmin(email, password);

  const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000';
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ baseURL: base });
    await page.goto('/yonetim/giris');
    await page.getByLabel('E-posta').fill(email);
    await page.getByLabel('Şifre').fill(password);
    await page.getByRole('button', { name: 'Giriş Yap' }).click();
    await page.waitForURL(/\/yonetim\/genel$/);
    fs.mkdirSync(path.dirname(ADMIN_STATE), { recursive: true });
    await page.context().storageState({ path: ADMIN_STATE });
  } finally {
    await browser.close();
  }
}
