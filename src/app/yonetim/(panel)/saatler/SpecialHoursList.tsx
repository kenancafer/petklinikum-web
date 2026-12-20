'use client';

import { startTransition, useActionState, useCallback, useEffect, useState } from 'react';
import { Field } from '@/components/panel/Field';
import { ConfirmDialog } from '@/components/panel/ConfirmDialog';
import { FormMessage } from '@/components/panel/FormMessage';
import { SubmitButton } from '@/components/panel/SubmitButton';
import type { ActionResult } from '@/lib/panel/action';
import { TR_MONTH_NAMES } from '@/lib/time/istanbul';
import { deleteSpecialHour, upsertSpecialHour } from './actions';

export type SpecialRow = {
  id: string; startDate: string; endDate: string; isClosed: boolean; opensAt: string; closesAt: string; note: string; past: boolean;
};

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${TR_MONTH_NAMES[m - 1]} ${y}`;
}

function SpecialForm({ row, onDone, onCancel }: { row: SpecialRow | null; onDone: (r: ActionResult) => void; onCancel: () => void }) {
  const [state, action] = useActionState(upsertSpecialHour, null);
  useEffect(() => {
    if (state?.ok) onDone(state);
  }, [state, onDone]);
  const vals = state && !state.ok ? state.values : undefined;
  const err = (k: string) => (state && !state.ok ? state.fieldErrors?.[k] : undefined);
  const v = (k: string, fallback: string) => vals?.[k] ?? fallback;
  const closed = vals ? vals.isClosed === 'on' : (row?.isClosed ?? true);
  return (
    <form action={action} className="panel-form" noValidate>
      {state && !state.ok && <FormMessage state={state} />}
      {row && <input type="hidden" name="id" value={row.id} />}
      <Field type="date" name="startDate" label="Başlangıç tarihi" defaultValue={v('startDate', row?.startDate ?? '')} error={err('startDate')} />
      <Field type="date" name="endDate" label="Bitiş tarihi" defaultValue={v('endDate', row?.endDate ?? '')} error={err('endDate')} />
      <label className="panel-check">
        <input type="checkbox" name="isClosed" defaultChecked={closed} />
        <span>Kapalı</span>
      </label>
      <Field
        type="time" name="opensAt" label="Açılış saati" defaultValue={v('opensAt', row?.opensAt ?? '')} error={err('opensAt')}
        hint="Yalnızca kapalı değilse gerekir."
      />
      <Field type="time" name="closesAt" label="Kapanış saati" defaultValue={v('closesAt', row?.closesAt ?? '')} error={err('closesAt')} />
      <Field name="note" label="Not" defaultValue={v('note', row?.note ?? '')} error={err('note')} hint="Sitede parantez içinde görünür. Örnek: Kurban Bayramı" />
      <div className="panel-actions">
        <SubmitButton>{row ? 'Güncelle' : 'Ekle'}</SubmitButton>
        {row && <button type="button" className="panel-btn panel-btn-ghost" onClick={onCancel}>Vazgeç</button>}
      </div>
    </form>
  );
}

export function SpecialHoursList({ rows }: { rows: SpecialRow[] }) {
  const [editing, setEditing] = useState<SpecialRow | null>(null);
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [delState, del] = useActionState(deleteSpecialHour, null);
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
      <SpecialForm key={editing?.id ?? 'new'} row={editing} onDone={done} onCancel={cancel} />
      <h2>Kayıtlı özel günler</h2>
      {rows.length === 0 ? (
        <p>Henüz özel gün yok.</p>
      ) : (
        <ul className="panel-list">
          {rows.map((r) => (
            <li key={r.id} className="panel-list-item" style={r.past ? { opacity: 0.5 } : undefined}>
              <div>
                <strong>{r.startDate === r.endDate ? fmtDate(r.startDate) : `${fmtDate(r.startDate)} – ${fmtDate(r.endDate)}`}</strong>
                <div>{r.isClosed ? 'Kapalı' : `${r.opensAt}–${r.closesAt}`}{r.note ? ` · ${r.note}` : ''}</div>
              </div>
              <div className="panel-actions">
                <button type="button" className="panel-btn panel-btn-ghost" onClick={() => { setNotice(null); setEditing(r); window.scrollTo({ top: 0 }); }}>
                  Düzenle
                </button>
                <ConfirmDialog
                  triggerLabel="Sil"
                  text={`${fmtDate(r.startDate)} tarihli özel gün silinsin mi?`}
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
