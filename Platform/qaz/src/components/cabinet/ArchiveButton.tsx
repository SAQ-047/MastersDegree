"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { NETWORK_ERROR, apiErrorMessage } from "@/lib/api-errors";
import type { Locale } from "@/lib/i18n";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

export function ArchiveButton({
  url,
  archived,
  locale,
  kind,
}: {
  url: string;
  archived: boolean;
  locale: Locale;
  kind: "text" | "experiment";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const { confirm, dialog } = useConfirm(locale);
  const { notify, toasts } = useToast();
  const kk = locale === "kk";

  async function handleClick() {
    if (!archived) {
      const ok = await confirm({
        title: kind === "text" ? (kk ? "Мәтінді мұрағатқа жіберу?" : "Отправить текст в архив?") : kk ? "Зерттеуді мұрағатқа жіберу?" : "Отправить исследование в архив?",
        message:
          kind === "text"
            ? kk
              ? "Мәтін сайттан жасырылады, бірақ өшірілмейді. Оны кез келген уақытта қайтаруға болады."
              : "Текст исчезнет с сайта, но не будет удалён. Его можно вернуть в любой момент."
            : kk
            ? "Барлық жауаптар мен нәтижелер сақталады. Зерттеуді кез келген уақытта қайтаруға болады."
            : "Все ответы и результаты сохранятся. Исследование можно вернуть в любой момент.",
        confirmLabel: kk ? "Мұрағатқа жіберу" : "В архив",
      });
      if (!ok) return;
    }
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: !archived }),
      });
      if (!res.ok) {
        let serverMessage: string | undefined;
        try {
          serverMessage = ((await res.json()) as { error?: string }).error;
        } catch {
          serverMessage = undefined;
        }
        notify("error", apiErrorMessage(serverMessage, res.status, locale));
        return;
      }
      notify("success", archived ? (kk ? "Мұрағаттан қайтарылды." : "Возвращено из архива.") : kk ? "Мұрағатқа жіберілді." : "Перенесено в архив.");
      router.refresh();
    } catch {
      notify("error", NETWORK_ERROR[locale]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={handleClick}>
        {archived ? (kk ? "Мұрағаттан қайтару" : "Вернуть из архива") : kk ? "Мұрағатқа" : "В архив"}
      </button>
      {dialog}
      {toasts}
    </>
  );
}
