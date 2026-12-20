import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Çerezsiz anon istemci: ana sayfa statik kalsın diye cookies()/headers() kullanılmaz. */
export function createPublicClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY tanımlı olmalı');
  return createClient(url, key, { auth: { persistSession: false } });
}
