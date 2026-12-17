"use client";

import { useCallback, useState, type ReactNode } from "react";

type ToastKind = "error" | "success";

export function useToast(): { notify: (kind: ToastKind, message: string) => void; toasts: ReactNode } {
  const [items, setItems] = useState<Array<{ id: number; kind: ToastKind; message: string }>>([]);

  const notify = useCallback((kind: ToastKind, message: string) => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, kind, message }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);

  const toasts = (
    <div className="toast-region" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`}>
          {t.message}
        </div>
      ))}
    </div>
  );

  return { notify, toasts };
}
