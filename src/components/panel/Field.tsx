import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

/** Hata sonrası değerleri korumak için `defaultValue={state?.values?.x ?? initial.x}` verin. */
type Common = { name: string; label: string; error?: string; hint?: string; defaultValue?: string | number };
type Props =
  | (Common & { as?: 'input' } & Omit<InputHTMLAttributes<HTMLInputElement>, 'name'>)
  | (Common & { as: 'textarea' } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'name'>)
  | (Common & { as: 'select' } & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'name'>);

export function Field(props: Props) {
  const { name, label, error, hint, as = 'input', ...rest } = props;
  const id = `f-${name}`;
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  const shared = { id, name, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy };
  return (
    <div className="panel-field">
      <label htmlFor={id}>{label}</label>
      {as === 'textarea' ? (
        <textarea rows={4} {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)} {...shared} />
      ) : as === 'select' ? (
        <select {...(rest as SelectHTMLAttributes<HTMLSelectElement>)} {...shared} />
      ) : (
        <input {...(rest as InputHTMLAttributes<HTMLInputElement>)} {...shared} />
      )}
      {hint && <small id={hintId} className="panel-hint">{hint}</small>}
      {error && <small id={errId} className="panel-field-error">{error}</small>}
    </div>
  );
}
