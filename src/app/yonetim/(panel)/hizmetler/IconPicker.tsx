import { ICONS } from '@/components/icons';
import type { IconKey } from '@/lib/content/types';
import { ICON_KEYS } from '@/lib/validation/services';

export const ICON_LABELS: Record<IconKey, string> = {
  stethoscope: 'Steteskop',
  scissors: 'Makas',
  baby: 'Yavru',
  'scan-line': 'Tarama',
  bone: 'Kemik',
  'flask-conical': 'Laboratuvar tüpü',
  sparkles: 'Parıltı',
  syringe: 'Şırınga',
  bed: 'Yatak',
  bath: 'Banyo',
  house: 'Ev',
  'heart-pulse': 'Kalp atışı',
  'paw-print': 'Pati izi',
};

export function IconPicker({ defaultValue, error }: { defaultValue?: string; error?: string }) {
  return (
    <fieldset className="panel-icons" aria-describedby={error ? 'f-icon-err' : undefined}>
      <legend>İkon</legend>
      <div className="panel-icons-grid">
        {ICON_KEYS.map((key) => {
          const Icon = ICONS[key];
          return (
            <label key={key} className="panel-icon-option">
              <input type="radio" name="icon" value={key} defaultChecked={defaultValue === key} />
              <Icon aria-hidden="true" size={24} />
              <span>{ICON_LABELS[key]}</span>
            </label>
          );
        })}
      </div>
      {error && <small id="f-icon-err" className="panel-field-error">{error}</small>}
    </fieldset>
  );
}
