import type { ActionResult } from '@/lib/panel/action';

export function FormMessage({ state }: { state: ActionResult | null }) {
  if (!state) return null;
  return (
    <>
      <p role={state.ok ? 'status' : 'alert'} className={state.ok ? 'panel-ok' : 'panel-alert'}>{state.message}</p>
      {!state.ok && state.fieldErrors?._form && <p role="alert" className="panel-alert">{state.fieldErrors._form}</p>}
      {state.ok && state.warning && <p role="status" className="panel-warn">{state.warning}</p>}
    </>
  );
}
