'use client';

import { useActionState } from 'react';
import { Field } from '@/components/panel/Field';
import { FormMessage } from '@/components/panel/FormMessage';
import { SubmitButton } from '@/components/panel/SubmitButton';
import { TR_DAY_NAMES } from '@/lib/time/istanbul';
import { saveWeeklyHours } from './actions';

export type DayValues = { opensAt: string; closesAt: string; isClosed: boolean };

export function WeeklyHoursForm({ initial }: { initial: DayValues[] }) {
  const [state, action] = useActionState(saveWeeklyHours, null);
  const vals = state && !state.ok ? state.values : undefined;
  const err = (k: string) => (state && !state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <form action={action} className="panel-form" noValidate>
      <FormMessage state={state} />
      {TR_DAY_NAMES.map((name, d) => {
        const closed = vals ? vals[`d${d}_isClosed`] === 'on' : initial[d].isClosed;
        return (
          <fieldset key={d} className="panel-day">
            <legend>{name}</legend>
            <Field
              type="time" name={`d${d}_opensAt`} label={`${name} açılış`}
              defaultValue={vals?.[`d${d}_opensAt`] ?? initial[d].opensAt} error={err(`d${d}_opensAt`)}
            />
            <Field
              type="time" name={`d${d}_closesAt`} label={`${name} kapanış`}
              defaultValue={vals?.[`d${d}_closesAt`] ?? initial[d].closesAt} error={err(`d${d}_closesAt`)}
            />
            <label className="panel-check">
              <input type="checkbox" name={`d${d}_isClosed`} defaultChecked={closed} />
              <span>{name} kapalı</span>
            </label>
          </fieldset>
        );
      })}
      <SubmitButton>Kaydet</SubmitButton>
    </form>
  );
}
