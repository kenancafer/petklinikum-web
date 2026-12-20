'use client';

import { useActionState, useEffect } from 'react';
import { Field } from '@/components/panel/Field';
import { FormMessage } from '@/components/panel/FormMessage';
import { SubmitButton } from '@/components/panel/SubmitButton';
import { createService, updateService } from './actions';
import { IconPicker } from './IconPicker';

export type ServiceRow = { id: string; groupId: string; title: string; description: string; icon: string; isVisible: boolean };

export function ServiceForm({
  groups, row, onDone,
}: {
  groups: Array<{ id: string; name: string }>;
  row: ServiceRow | null;
  onDone: (message?: string) => void;
}) {
  const [state, action] = useActionState(row ? updateService : createService, null);
  useEffect(() => {
    if (state?.ok && row) onDone(state.message);
  }, [state, row, onDone]);
  const vals = state && !state.ok ? state.values : undefined;
  const err = (k: string) => (state && !state.ok ? state.fieldErrors?.[k] : undefined);
  const v = (k: string, fallback: string) => vals?.[k] ?? fallback;
  return (
    <form action={action} className="panel-form" noValidate>
      <h2>{row ? `"${row.title}" düzenleniyor` : 'Yeni hizmet'}</h2>
      <FormMessage state={state} />
      {row && <input type="hidden" name="id" value={row.id} />}
      <Field name="title" label="Başlık" defaultValue={v('title', row?.title ?? '')} error={err('title')} autoComplete="off" />
      <Field
        as="textarea" name="description" label="Açıklama" defaultValue={v('description', row?.description ?? '')}
        error={err('description')} hint="10–200 karakter. Sitede kartın altında görünür."
      />
      <Field as="select" name="groupId" label="Grup" defaultValue={v('groupId', row?.groupId ?? groups[0]?.id ?? '')} error={err('groupId')}>
        {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
      </Field>
      <IconPicker defaultValue={v('icon', row?.icon ?? '')} error={err('icon')} />
      <div className="panel-actions">
        <SubmitButton>{row ? 'Güncelle' : 'Ekle'}</SubmitButton>
        {row && <button type="button" className="panel-btn panel-btn-ghost" onClick={() => onDone()}>Vazgeç</button>}
      </div>
    </form>
  );
}
