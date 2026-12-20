'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { requestPasswordReset } from '../giris/actions';

export default function SifreSifirlaPage() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  return (
    <div className="panel-auth">
      <form action={action} className="panel-card" noValidate>
        <h1>Şifremi unuttum</h1>
        {state?.error && <p role="alert" className="panel-alert">{state.error}</p>}
        {state?.ok && <p role="status" className="panel-ok">{state.ok}</p>}
        <label className="panel-field">E-posta
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <button type="submit" className="panel-btn" disabled={pending}>Bağlantı Gönder</button>
        <p><Link href="/yonetim/giris" className="panel-linkline">Girişe dön</Link></p>
      </form>
    </div>
  );
}
