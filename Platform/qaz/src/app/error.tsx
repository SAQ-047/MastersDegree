"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const lang = useSyncExternalStore(
    () => () => {},
    () => document.documentElement.lang,
    () => "kk"
  );
  const locale: Locale = lang === "ru" ? "ru" : "kk";

  return (
    <div className="container-narrow" style={{ paddingBlock: "72px" }}>
      <section className="editorial-sheet stack-sm" style={{ padding: "32px" }}>
        <h1>{locale === "kk" ? "Бет ашылмады" : "Не удалось открыть страницу"}</h1>
        <p style={{ color: "var(--ink-muted)" }}>
          {locale === "kk"
            ? "Күтпеген қате орын алды. Қайталап көріңіз, ал егер қате сақталса, басты бетке оралыңыз."
            : "Произошла непредвиденная ошибка. Повторите попытку, а если ошибка не исчезнет — вернитесь на главную."}
        </p>
        <div className="row-wrap">
          <button type="button" className="btn btn-primary" onClick={reset}>
            {locale === "kk" ? "Қайталау" : "Повторить"}
          </button>
          <Link href="/" className="btn btn-secondary">
            {locale === "kk" ? "Басты бетке" : "На главную"}
          </Link>
        </div>
      </section>
    </div>
  );
}
