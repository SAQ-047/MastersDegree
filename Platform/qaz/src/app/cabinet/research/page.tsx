import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { experimentResponses, experimentRounds, experiments } from "@/db/schema";
import { canAccessExperiment, canEditExperiment, canManageResearch, getCurrentUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/locale.server";
import { PAGE_TITLES } from "@/lib/i18n";
import { GENRE_LABELS, ROUND_STATUS_LABELS, UI_TEXT, t } from "@/lib/i18n";
import { PageHeader } from "@/components/ui/PageHeader";
import { ArchiveButton } from "@/components/cabinet/ArchiveButton";
import { ArchiveTabs } from "@/components/cabinet/ArchiveTabs";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.cabinetResearch[locale] };
}

export default async function CabinetResearchPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const view = (await searchParams).view === "archive" ? "archive" : "active";
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canManageResearch(user)) redirect("/cabinet");

  const locale = await getServerLocale();
  const db = getDb();

  const allExps = await db.select().from(experiments).orderBy(desc(experiments.createdAt));
  const accessibleExps = allExps.filter((e) => canAccessExperiment(user, e.ownerId, e.isDemo));
  const activeCount = accessibleExps.filter((e) => !e.archivedAt).length;
  const archivedCount = accessibleExps.length - activeCount;
  const visibleExps = accessibleExps.filter((e) => (view === "archive" ? e.archivedAt : !e.archivedAt));

  const expIds = visibleExps.map((e) => e.id);
  const allRounds =
    expIds.length > 0
      ? await db
          .select()
          .from(experimentRounds)
          .where(inArray(experimentRounds.experimentId, expIds))
      : [];

  const roundIds = allRounds.map((r) => r.id);
  const allResponses =
    roundIds.length > 0
      ? await db
          .select({ roundId: experimentResponses.roundId })
          .from(experimentResponses)
          .where(inArray(experimentResponses.roundId, roundIds))
      : [];
  const responsesByRound = new Map<string, number>();
  for (const r of allResponses) {
    responsesByRound.set(r.roundId, (responsesByRound.get(r.roundId) ?? 0) + 1);
  }

  const roundsByExp = new Map<string, typeof allRounds>();
  for (const r of allRounds) {
    if (!roundsByExp.has(r.experimentId)) roundsByExp.set(r.experimentId, []);
    roundsByExp.get(r.experimentId)!.push(r);
  }

  return (
    <>
    <div className="stack-md">
      <PageHeader
        crumbsLabel={locale === "kk" ? "Навигация жолы" : "Навигационная цепочка"}
        crumbs={[
          { label: "Кабинет", href: "/cabinet" },
          { label: locale === "kk" ? "Зерттеулер" : "Исследования" },
        ]}
        title={locale === "kk" ? "Зерттеулер" : "Исследования"}
        description={
          locale === "kk"
            ? "Зерттеу — бір мәтіннің төрт нұсқасы. Раундты жариялап, қатысушыларға сілтеме жібересіз, олар мәтінді бағалайды."
            : "Исследование — это четыре версии одного текста. Вы публикуете раунд, отправляете участникам ссылку, и они оценивают текст."
        }
        actions={
          <Link href="/cabinet/research/new" className="btn btn-primary">
            {locale === "kk" ? "+ Жаңа зерттеу" : "+ Новое исследование"}
          </Link>
        }
      />

      <ArchiveTabs
        locale={locale}
        basePath="/cabinet/research"
        view={view}
        activeCount={activeCount}
        archivedCount={archivedCount}
      />

      {visibleExps.length === 0 ? (
        <div className="editorial-sheet stack-sm" style={{ padding: "32px", textAlign: "center" }}>
          <h2 style={{ fontSize: "1.25rem" }}>
            {view === "archive"
              ? locale === "kk" ? "Мұрағат бос" : "Архив пуст"
              : locale === "kk" ? "Зерттеу әлі жоқ" : "Исследований пока нет"}
          </h2>
          <div hidden={view === "archive"}>
            <Link href="/cabinet/research/new" className="btn btn-primary">
              {locale === "kk" ? "+ Жаңа зерттеу құру" : "+ Новое исследование"}
            </Link>
          </div>
        </div>
      ) : (
      <div className="data-table-wrap">
        <table className="data-table">
          <caption className="sr-only">{locale === "kk" ? "Зерттеулер тізімі" : "Список исследований"}</caption>
          <thead>
            <tr>
              <th>{locale === "kk" ? "Зерттеу" : "Исследование"}</th>
              <th>{locale === "kk" ? "Соңғы раунд" : "Последний раунд"}</th>
              <th>{locale === "kk" ? "Жауаптар" : "Ответов"}</th>
              <th>{locale === "kk" ? "Әрекет" : "Действия"}</th>
            </tr>
          </thead>
          <tbody>
            {visibleExps.map((exp) => {
              const rList = [...(roundsByExp.get(exp.id) ?? [])].sort(
                (a, b) => b.roundNumber - a.roundNumber
              );
              const last = rList[0];
              const answers = rList.reduce((sum, r) => sum + (responsesByRound.get(r.id) ?? 0), 0);
              return (
                <tr key={exp.id}>
                  <td>
                    <div className="stack-xs" style={{ gap: "4px" }}>
                      <div className="row-wrap" style={{ gap: "6px" }}>
                        <Link href={`/cabinet/research/${exp.id}`} style={{ fontWeight: 600 }}>
                          {locale === "kk" ? exp.titleKk : exp.titleRu}
                        </Link>
                        {exp.isDemo && (
                          <span className="badge badge-demo">
                            {t(UI_TEXT.common.demoDataBadge, locale)}
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: "0.875rem", color: "var(--ink-muted)" }}>
                        {GENRE_LABELS[exp.genre][locale]}
                      </span>
                    </div>
                  </td>
                  <td>
                    {last ? (
                      <span className={`badge ${last.status === "published" ? "badge-verified" : ""}`}>
                        {locale === "kk" ? `${last.roundNumber}-раунд · ` : `Раунд ${last.roundNumber} · `}
                        {ROUND_STATUS_LABELS[last.status][locale]}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{answers}</td>
                  <td>
                    <div className="row-wrap" style={{ gap: "8px" }}>
                      <Link
                        href={`/cabinet/research/${exp.id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        {locale === "kk" ? "Ашу" : "Открыть"}
                      </Link>
                      {canEditExperiment(user, exp.ownerId) && (
                        <ArchiveButton
                          url={`/api/research/experiments/${exp.id}/archive`}
                          archived={Boolean(exp.archivedAt)}
                          locale={locale}
                          kind="experiment"
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </div>
    </>
  );
}
