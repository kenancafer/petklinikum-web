'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useActionState } from 'react';
import { signIn } from './actions';

export default function GirisPage() {
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <div className="panel-auth">
      <form action={action} className="panel-card" noValidate>
        <Image className="panel-auth-logo" src="/brand/logo.png" alt="Pet Klinikum logosu" width={96} height={111} priority />
        <h1>Yönetim Paneli</h1>
        {state?.error && <p role="alert" className="panel-alert">{state.error}</p>}
        <label className="panel-field">E-posta
          <input name="email" type="email" autoComplete="username" required defaultValue={state?.email ?? ''} />
        </label>
        <label className="panel-field">Şifre
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button type="submit" className="panel-btn" disabled={pending}>Giriş Yap</button>
        <p><Link href="/yonetim/sifre-sifirla" className="panel-linkline">Şifremi unuttum</Link></p>
      </form>
    </div>
  );
}
