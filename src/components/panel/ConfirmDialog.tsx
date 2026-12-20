'use client';

import { useRef } from 'react';

type Props = {
  triggerLabel: string;
  /** Görünen metin kısaysa ("Sil") ekran okuyucu için tam ad. */
  triggerAriaLabel?: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
};

export function ConfirmDialog({ triggerLabel, triggerAriaLabel, text, confirmLabel, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    dialog.current?.close();
    trigger.current?.focus();
  };
  return (
    <>
      <button type="button" ref={trigger} aria-label={triggerAriaLabel} className="panel-btn panel-btn-danger" onClick={() => dialog.current?.showModal()}>
        {triggerLabel}
      </button>
      <dialog ref={dialog} className="panel-dialog" aria-label={text} onClose={() => trigger.current?.focus()}>
        <p>{text}</p>
        <div className="panel-dialog-actions">
          <button type="button" className="panel-btn panel-btn-ghost" onClick={close}>Vazgeç</button>
          <button
            type="button"
            className="panel-btn panel-btn-danger"
            onClick={() => {
              onConfirm();
              close();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
