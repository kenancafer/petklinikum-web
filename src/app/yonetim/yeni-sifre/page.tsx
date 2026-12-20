'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';

export default function YeniSifrePage() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // createBrowserClient (PKCE, detectSessionInUrl) ?code= değerini kendisi değiş tokuş eder;
    // burada elle ikinci kez değiş tokuş edilmez, yalnızca oturumun oluşması beklenir.
    const supabase = createBrowserSupabase();
    const fail = () => setError('Bağlantı geçersiz ya da süresi dolmuş. Lütfen yeni bir bağlantı isteyin.');
    (async () => {
      try {
        // getSession, istemcinin başlatma (URL'deki kodu değiş tokuş) adımını bekler.
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          window.history.replaceState(null, '', window.location.pathname);
          setReady(true);
        } else fail();
      } catch {
        fail();
      }
    })();
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get('password') ?? '');
    if (password.length < 8) return setError('Şifre en az 8 karakter olmalı.');
    if (password !== String(fd.get('again') ?? '')) return setError('Şifreler aynı değil.');
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await createBrowserSupabase().auth.updateUser({ password });
      if (err) setError('Şifre güncellenemedi. Lütfen tekrar deneyin.');
      else setDone(true);
    } catch {
      setError('Bağlantı kurulamadı. Lütfen tekrar deneyin.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel-auth">
      <form onSubmit={onSubmit} className="panel-card" noValidate>
        <h1>Yeni şifre</h1>
        {error && <p role="alert" className="panel-alert">{error}</p>}
        {done ? (
          <>
            <p role="status" className="panel-ok">Şifreniz güncellendi.</p>
            <Link href="/yonetim/genel" className="panel-linkline">Panele git</Link>
          </>
        ) : (
          <>
            <label className="panel-field">Yeni şifre
              <input name="password" type="password" autoComplete="new-password" required minLength={8} />
            </label>
            <label className="panel-field">Yeni şifre (tekrar)
              <input name="again" type="password" autoComplete="new-password" required minLength={8} />
            </label>
            <button type="submit" className="panel-btn" disabled={!ready || busy}>Şifreyi Güncelle</button>
          </>
        )}
      </form>
    </div>
  );
}
