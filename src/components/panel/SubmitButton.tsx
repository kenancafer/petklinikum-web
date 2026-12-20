'use client';

import { useFormStatus } from 'react-dom';

export function SubmitButton({ children = 'Kaydet' }: { children?: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="panel-btn" disabled={pending}>
      {pending ? 'Kaydediliyor…' : children}
    </button>
  );
}
