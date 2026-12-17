import Link from "next/link";
import type { Locale } from "@/lib/i18n";

export function ArchiveTabs({
  locale,
  basePath,
  view,
  activeCount,
  archivedCount,
}: {
  locale: Locale;
  basePath: string;
  view: "active" | "archive";
  activeCount: number;
  archivedCount: number;
}) {
  const kk = locale === "kk";
  const tabs = [
    { key: "active" as const, href: basePath, label: kk ? "Белсенді" : "Активные", count: activeCount },
    { key: "archive" as const, href: `${basePath}?view=archive`, label: kk ? "Мұрағат" : "Архив", count: archivedCount },
  ];
  return (
    <nav className="row-wrap" aria-label={kk ? "Тізім түрі" : "Вид списка"}>
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={view === tab.key ? "page" : undefined}
          className={`btn btn-sm ${view === tab.key ? "btn-primary" : "btn-secondary"}`}
        >
          {tab.label} ({tab.count})
        </Link>
      ))}
    </nav>
  );
}
