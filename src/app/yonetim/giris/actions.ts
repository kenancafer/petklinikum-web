'use server';

import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';

export async function signIn(
  _prev: { error?: string } | null,
  formData: FormData,
): Promise<{ error?: string }> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!email || !password) return { error: 'E-posta veya şifre hatalı.' };
  try {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.status === undefined || error.status >= 500 || error.name === 'AuthRetryableFetchError') {
        return { error: 'Bağlantı kurulamadı. Lütfen tekrar deneyin.' };
      }
      return { error: 'E-posta veya şifre hatalı.' };
    }
  } catch {
    return { error: 'Bağlantı kurulamadı. Lütfen tekrar deneyin.' };
  }
  redirect('/yonetim/genel');
}

export async function signOut(): Promise<void> {
  const supabase = await createServerSupabase();
  // Yalnızca bu cihazın oturumu kapanır; diğer cihazlardaki (ve test) oturumlar etkilenmez.
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/yonetim/giris');
}

export async function requestPasswordReset(
  _prev: { error?: string; ok?: string } | null,
  formData: FormData,
): Promise<{ error?: string; ok?: string }> {
  const email = String(formData.get('email') ?? '').trim();
  if (!email) return { error: 'E-posta adresini yazın.' };
  try {
    const supabase = await createServerSupabase();
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${site}/yonetim/yeni-sifre` });
    if (error && (error.status === undefined || error.status >= 500)) {
      return { error: 'Bağlantı kurulamadı. Lütfen tekrar deneyin.' };
    }
  } catch {
    return { error: 'Bağlantı kurulamadı. Lütfen tekrar deneyin.' };
  }
  // Hesap var mı yok mu sızdırılmaz.
  return { ok: 'Bu e-posta kayıtlıysa şifre sıfırlama bağlantısı gönderildi.' };
}
