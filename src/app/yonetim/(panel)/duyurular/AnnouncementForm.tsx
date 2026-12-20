'use client';

import { startTransition, useActionState, useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '@/components/panel/ConfirmDialog';
import { Field } from '@/components/panel/Field';
import { FormMessage } from '@/components/panel/FormMessage';
import { SubmitButton } from '@/components/panel/SubmitButton';
import type { AnnouncementStatus } from '@/lib/announcements/announcements';
import type { ActionResult } from '@/lib/panel/action';
import { TR_MONTH_NAMES } from '@/lib/time/istanbul';
import { createAnnouncement, deleteAnnouncement, updateAnnouncement } from './actions';

export type AnnouncementRow = {
  id: string; message: string; buttonLabel: string; buttonUrl: string; startsLocal: string; endsLocal: string; status: AnnouncementStatus;
};

const BADGE: Record<AnnouncementStatus, string> = {
  'Yayında': 'panel-badge panel-badge-live',
  'Planlandı': 'panel-badge panel-badge-planned',
  'Süresi doldu': 'panel-badge panel-badge-expired',
};

/** "2027-06-15T09:30" → "15 Haziran 2027 09:30" */
function fmt(local: string): string {
  const [date, time] = local.split('T');
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${TR_MONTH_NAMES[m - 1]} ${y} ${time}`;
}

function AnnouncementForm({ row, onDone, onCancel }: { row: AnnouncementRow | null; onDone: (r: ActionResult) => void; onCancel: () => void }) {
  const [state, action] = useActionState(row ? updateAnnouncement : createAnnouncement, null);
  useEffect(() => {
    if (state?.ok) onDone(state);
  }, [state, onDone]);
  const vals = state && !state.ok ? state.values : undefined;
  const err = (k: string) => (state && !state.ok ? state.fieldErrors?.[k] : undefined);
  const v = (k: string, fallback: string) => vals?.[k] ?? fallback;
  return (
    <form action={action} className="panel-form" noValidate>
      {state && !state.ok && <FormMessage state={state} />}
      {row && <input type="hidden" name="id" value={row.id} />}
      <Field as="textarea" name="message" label="Duyuru metni" rows={3} defaultValue={v('message', row?.message ?? '')} error={err('message')} hint="3–160 karakter." />
      <Field type="datetime-local" name="startsLocal" label="Başlangıç" defaultValue={v('startsLocal', row?.startsLocal ?? '')} error={err('startsLocal')} />
      <Field
        type="datetime-local" name="endsLocal" label="Bitiş" defaultValue={v('endsLocal', row?.endsLocal ?? '')} error={err('endsLocal')}
        hint="Saatler İstanbul saatine göredir."
      />
      <Field name="buttonLabel" label="Buton yazısı" defaultValue={v('buttonLabel', row?.buttonLabel ?? '')} error={err('buttonLabel')} hint="İsteğe bağlı. Örnek: Hemen ara" />
      <Field
        name="buttonUrl" label="Buton bağlantısı" inputMode="url" autoCapitalize="none" spellCheck={false}
        defaultValue={v('buttonUrl', row?.buttonUrl ?? '')} error={err('buttonUrl')}
        hint="https:// veya tel: ile başlamalı. Örnek: tel:+905428386283"
      />
      <div className="panel-actions">
        <SubmitButton>{row ? 'Güncelle' : 'Ekle'}</SubmitButton>
        {row && <button type="button" className="panel-btn panel-btn-ghost" onClick={onCancel}>Vazgeç</button>}
      </div>
    </form>
  );
}

export function AnnouncementManager({ rows }: { rows: AnnouncementRow[] }) {
  const [editing, setEditing] = useState<AnnouncementRow | null>(null);
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [delState, del] = useActionState(deleteAnnouncement, null);
  useEffect(() => {
    if (delState) setNotice(delState);
  }, [delState]);
  // Kararlı kimlik: çocuktaki efekt yalnızca yeni bir sonuç geldiğinde çalışır (eski sonuç yeniden yazılmaz).
  const done = useCallback((r: ActionResult) => {
    setEditing(null);
    setNotice(r);
  }, []);
  const cancel = useCallback(() => setEditing(null), []);
  return (
    <>
      <FormMessage state={notice} />
      <AnnouncementForm key={editing?.id ?? 'new'} row={editing} onDone={done} onCancel={cancel} />
      <h2>Kayıtlı duyurular</h2>
      {rows.length === 0 ? (
        <p>Henüz duyuru yok.</p>
      ) : (
        <ul className="panel-list">
          {rows.map((r) => (
            <li key={r.id} className="panel-list-item">
              <div>
                <span className={BADGE[r.status]}>{r.status}</span>
                <p style={{ margin: '8px 0 4px', fontWeight: 700 }}>{r.message}</p>
                <div>{fmt(r.startsLocal)} – {fmt(r.endsLocal)}</div>
                {r.buttonLabel && <div>Buton: {r.buttonLabel} → {r.buttonUrl}</div>}
              </div>
              <div className="panel-actions">
                <button type="button" className="panel-btn panel-btn-ghost" onClick={() => { setNotice(null); setEditing(r); window.scrollTo({ top: 0 }); }}>
                  Düzenle
                </button>
                <ConfirmDialog
                  triggerLabel="Sil"
                  text="Bu duyuru silinsin mi?"
                  confirmLabel="Evet, sil"
                  onConfirm={() => startTransition(() => { const fd = new FormData(); fd.set('id', r.id); del(fd); })}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
