/**
 * Sitenin kök adresi. Üretimde `NEXT_PUBLIC_SITE_URL` zorunludur: eksikse sessizce
 * localhost'a düşmek yerine derleme/çalışma hata verir (canonical, sitemap ve
 * şifre sıfırlama bağlantıları yanlış adrese gitmesin). Yalnızca E2E=1 iken
 * (CI'daki yerel derleme) yerel adres kullanılabilir.
 */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (!raw) {
    if (process.env.NODE_ENV === 'production' && process.env.E2E !== '1') {
      throw new Error('NEXT_PUBLIC_SITE_URL tanımlı olmalı (ör. https://alan-adi.com).');
    }
    return 'http://localhost:3000';
  }
  return raw.replace(/\/$/, '');
}
