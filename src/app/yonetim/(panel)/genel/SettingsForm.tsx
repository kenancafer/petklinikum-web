'use client';

import { useActionState } from 'react';
import { Field } from '@/components/panel/Field';
import { FormMessage } from '@/components/panel/FormMessage';
import { SubmitButton } from '@/components/panel/SubmitButton';
import { saveSettings } from './actions';

export type SettingsValues = {
  clinicName: string; heroTitle: string; heroSubtitle: string; phoneDisplay: string; phoneE164: string;
  address: string; mapsUrl: string; instagramUrl: string; youtubeUrl: string;
};

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const [state, action] = useActionState(saveSettings, null);
  const vals = state && !state.ok ? state.values : undefined;
  const v = (k: keyof SettingsValues) => vals?.[k] ?? initial[k];
  const e = (k: keyof SettingsValues) => (state && !state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <form action={action} className="panel-form" noValidate>
      <FormMessage state={state} />
      <Field name="clinicName" label="Klinik adı" defaultValue={v('clinicName')} error={e('clinicName')} autoComplete="off" />
      <Field name="heroTitle" label="Ana başlık" defaultValue={v('heroTitle')} error={e('heroTitle')} hint="Vurgulamak istediğiniz kelimeyi *yıldız* içine alın." />
      <Field as="textarea" name="heroSubtitle" label="Alt başlık" defaultValue={v('heroSubtitle')} error={e('heroSubtitle')} />
      <Field name="phoneDisplay" label="Görünen telefon" defaultValue={v('phoneDisplay')} error={e('phoneDisplay')} inputMode="tel" />
      <Field
        name="phoneE164" label="Telefon (uluslararası biçim)" defaultValue={v('phoneE164')} error={e('phoneE164')}
        inputMode="tel" hint="Örnek: +905428386283. Arama düğmesi bu numarayı kullanır."
      />
      <Field as="textarea" name="address" label="Adres" defaultValue={v('address')} error={e('address')} />
      <Field name="mapsUrl" label="Harita bağlantısı" defaultValue={v('mapsUrl')} error={e('mapsUrl')} inputMode="url" />
      <Field name="instagramUrl" label="Instagram bağlantısı (isteğe bağlı)" defaultValue={v('instagramUrl')} error={e('instagramUrl')} inputMode="url" />
      <Field name="youtubeUrl" label="YouTube bağlantısı (isteğe bağlı)" defaultValue={v('youtubeUrl')} error={e('youtubeUrl')} inputMode="url" />
      <SubmitButton>Kaydet</SubmitButton>
    </form>
  );
}
