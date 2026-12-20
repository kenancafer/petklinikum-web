import 'server-only';
import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { createServerSupabase } from '@/lib/supabase/server';

/** Oturum yoksa giriş sayfasına yönlendirir. getUser() token'ı sunucuda doğrular. */
export async function requireUser(): Promise<User> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/yonetim/giris');
  return data.user;
}
