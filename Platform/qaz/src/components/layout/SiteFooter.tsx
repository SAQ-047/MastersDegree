import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { THESIS_TITLES } from "@/lib/i18n";

export function SiteFooter({ locale }: { locale: Locale }) {
  const kk = locale === "kk";
  return (
    <footer className="site-footer">
      <div className="container footer-cols">
        <div className="footer-brand">
          <span className="brand-link" style={{ pointerEvents: "none" }}>
            <span className="brand-mark" aria-hidden="true" />
            QazStyle Lab
          </span>
          <p>
            {kk
              ? "Магистрлік зерттеудің цифрлық платформасы. Оқу материалдары «Оқу үлгісі» ретінде таңбаланған."
              : "Цифровая платформа магистерского исследования. Учебные материалы отмечены как «Учебный пример»."}
          </p>
        </div>

        <nav className="footer-col" aria-label={kk ? "Сайт бөлімдері" : "Разделы сайта"}>
          <h2 className="footer-title">{kk ? "Бөлімдер" : "Разделы"}</h2>
          <Link href="/texts">{kk ? "Мәтіндер" : "Тексты"}</Link>
          <Link href="/lab">{kk ? "Зертхана" : "Лаборатория"}</Link>
          <Link href="/exercises">{kk ? "Тапсырмалар" : "Упражнения"}</Link>
        </nav>

        <nav className="footer-col" aria-label={kk ? "Зерттеу туралы" : "О проекте"}>
          <h2 className="footer-title">{kk ? "Жоба туралы" : "О проекте"}</h2>
          <Link href="/methodology">{kk ? "Әдістеме" : "Методика"}</Link>
          <Link href="/login">{kk ? "Қызметкерлерге кіру" : "Вход для сотрудников"}</Link>
        </nav>
      </div>
      <div className="container footer-bottom">
        <p lang={locale}>{THESIS_TITLES[locale]}</p>
      </div>
    </footer>
  );
}
