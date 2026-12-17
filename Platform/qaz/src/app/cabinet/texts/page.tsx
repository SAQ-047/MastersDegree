import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { texts, textVersions } from "@/db/schema";
import { canEditTexts, getCurrentUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/locale.server";
import { PAGE_TITLES } from "@/lib/i18n";
import { GENRE_LABELS, PUBLISH_STATUS_LABELS, REVIEW_STATUS_LABELS } from "@/lib/i18n";
import { PageHeader } from "@/components/ui/PageHeader";
import { ArchiveButton } from "@/components/cabinet/ArchiveButton";
import { ArchiveTabs } from "@/components/cabinet/ArchiveTabs";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.cabinetTexts[locale] };
}

export default async function CabinetTextsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const view = (await searchParams).view === "archive" ? "archive" : "active";
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canEditTexts(user)) redirect("/cabinet");

  const locale = await getServerLocale();
  const db = getDb();

  const allTextRows = await db.select().from(texts).orderBy(desc(texts.updatedAt));
  const activeCount = allTextRows.filter((r) => !r.archivedAt).length;
  const archivedCount = allTextRows.length - activeCount;
  const textRows = allTextRows.filter((r) => (view === "archive" ? r.archivedAt : !r.archivedAt));
  const verIds = textRows
    .map((t) => t.currentVersionId)
    .filter((id): id is string => Boolean(id));
  const verRows =
    verIds.length > 0
      ? await db.select().from(textVersions).where(inArray(textVersions.id, verIds))
      : [];
  const verMap = new Map(verRows.map((v) => [v.id, v]));

  return (
    <>
    <div className="stack-md">
      <PageHeader
        crumbsLabel={locale === "kk" ? "Навигация жолы" : "Навигационная цепочка"}
        crumbs={[
          { label: locale === "kk" ? "Кабинет" : "Кабинет", href: "/cabinet" },
          { label: locale === "kk" ? "Мәтіндер" : "Тексты" },
        ]}
        title={locale === "kk" ? "Мәтіндер және белгілеу" : "Тексты и разметка"}
        description={
          locale === "kk"
            ? "Мұнда оқу мәтіндерін қосып, көркемдегіш тәсілдерді белгілейсіз. Жарияланған мәтіндер сайттың «Мәтіндер» бөлімінде көрінеді."
            : "Здесь вы добавляете учебные тексты и размечаете выразительные приёмы. Опубликованные тексты появляются в разделе «Тексты» на сайте."
        }
        actions={
          <Link href="/cabinet/texts/new" className="btn btn-primary">
            {locale === "kk" ? "+ Жаңа мәтін" : "+ Добавить текст"}
          </Link>
        }
      />

      <ArchiveTabs
        locale={locale}
        basePath="/cabinet/texts"
        view={view}
        activeCount={activeCount}
        archivedCount={archivedCount}
      />

      {textRows.length === 0 ? (
        <div className="editorial-sheet stack-sm" style={{ padding: "32px", textAlign: "center" }}>
          <h2 style={{ fontSize: "1.25rem" }}>
            {view === "archive"
              ? locale === "kk" ? "Мұрағат бос" : "Архив пуст"
              : locale === "kk" ? "Мәтін әлі жоқ" : "Текстов пока нет"}
          </h2>
          {view === "active" && (
          <p style={{ color: "var(--ink-muted)" }}>
            {locale === "kk" ? "Алғашқы мәтінді қосып көріңіз." : "Добавьте первый текст."}
          </p>
          )}
          <div hidden={view === "archive"}>
            <Link href="/cabinet/texts/new" className="btn btn-primary">
              {locale === "kk" ? "+ Жаңа мәтін қосу" : "+ Добавить текст"}
            </Link>
          </div>
        </div>
      ) : (
      <div className="data-table-wrap">
        <table className="data-table">
          <caption className="sr-only">{locale === "kk" ? "Мәтіндер тізімі" : "Список текстов"}</caption>
          <thead>
            <tr>
              <th>{locale === "kk" ? "Тақырып" : "Заголовок"}</th>
              <th>{locale === "kk" ? "Жанр" : "Жанр"}</th>
              <th>{locale === "kk" ? "Сайтта" : "На сайте"}</th>
              <th>{locale === "kk" ? "Тексеру" : "Проверка"}</th>
              <th>{locale === "kk" ? "Әрекет" : "Действия"}</th>
            </tr>
          </thead>
          <tbody>
            {textRows.map((row) => {
              const ver = row.currentVersionId ? verMap.get(row.currentVersionId) : null;
              return (
                <tr key={row.id}>
                  <td>
                    <Link href={`/cabinet/texts/${row.id}`} lang="kk" style={{ fontWeight: 600 }}>
                      {ver?.titleKk ?? row.slug}
                    </Link>
                  </td>
                  <td>{GENRE_LABELS[row.genre][locale]}</td>
                  <td>
                    <span className={`badge ${row.status === "published" ? "badge-verified" : ""}`}>
                      {PUBLISH_STATUS_LABELS[row.status][locale]}
                    </span>
                  </td>
                  <td>{REVIEW_STATUS_LABELS[row.reviewStatus][locale]}</td>
                  <td>
                    <div className="row-wrap" style={{ gap: "8px" }}>
                      {!row.archivedAt && (
                        <Link href={`/cabinet/texts/${row.id}`} className="btn btn-secondary btn-sm">
                          {locale === "kk" ? "Өңдеу" : "Редактировать"}
                        </Link>
                      )}
                      {row.status === "published" && (
                        <Link href={`/texts/${row.slug}`} className="btn btn-ghost btn-sm">
                          {locale === "kk" ? "Сайтта көру" : "Открыть на сайте"}
                        </Link>
                      )}
                      <ArchiveButton
                        url={`/api/cabinet/texts/${row.id}/archive`}
                        archived={Boolean(row.archivedAt)}
                        locale={locale}
                        kind="text"
                      />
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
