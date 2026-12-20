'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';

// token_hash tek kullanımlıktır. Geliştirme modunda (StrictMode) efekt iki kez çalışır;
// aynı token için ikinci bir verifyOtp çağrısı yapılmasın diye süren doğrulama paylaşılır.
const pendingVerifications = new Map<string, Promise<boolean>>();

export default function YeniSifrePage() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // İki bağlantı biçimi desteklenir:
    //  - ?code=…  (PKCE): createBrowserClient (detectSessionInUrl) kendisi değiş tokuş eder; burada yalnızca oturum beklenir.
    //  - ?token_hash=…&type=recovery: e-posta şablonu token_hash akışını kullanır; tarayıcıdan bağımsız çalışır
    //    (bağlantı başka tarayıcıda açılsa da), bu yüzden verifyOtp ile doğrulanır.
    const supabase = createBrowserSupabase();
    const fail = () => setError('Bağlantı geçersiz ya da süresi dolmuş. Lütfen yeni bir bağlantı isteyin.');
    (async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const tokenHash = params.get('token_hash');
        if (tokenHash && params.get('type') === 'recovery') {
          let verification = pendingVerifications.get(tokenHash);
          if (!verification) {
            verification = supabase.auth
              .verifyOtp({ type: 'recovery', token_hash: tokenHash })
              .then(({ error: otpError }) => !otpError);
            pendingVerifications.set(tokenHash, verification);
          }
          if (!(await verification)) return fail();
        }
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
