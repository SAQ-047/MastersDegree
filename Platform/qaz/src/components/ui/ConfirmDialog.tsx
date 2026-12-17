"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
}

export function useConfirm(locale: Locale): {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  dialog: ReactNode;
} {
  const ref = useRef<HTMLDialogElement | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);

  const confirm = useCallback((next: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setOptions(next);
      ref.current?.showModal();
    });
  }, []);

  function finish(value: boolean) {
    ref.current?.close();
    resolver.current?.(value);
    resolver.current = null;
  }

  const dialog = (
    <dialog
      ref={ref}
      className="confirm-dialog"
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        finish(false);
      }}
    >
      <div className="confirm-dialog-body">
        <h2 id="confirm-title">{options?.title}</h2>
        <p>{options?.message}</p>
      </div>
      <div className="confirm-dialog-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => finish(false)} autoFocus>
          {locale === "kk" ? "Болдырмау" : "Отмена"}
        </button>
        <button
          type="button"
          className={`btn btn-sm ${options?.danger ? "btn-danger" : "btn-primary"}`}
          onClick={() => finish(true)}
        >
          {options?.confirmLabel}
        </button>
      </div>
    </dialog>
  );

  return { confirm, dialog };
}
