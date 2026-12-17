import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { annotations, texts, textVersions } from "@/db/schema";
import { canEditTexts, getCurrentUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/locale.server";
import { TextEditor } from "@/components/cabinet/TextEditor";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: locale === "kk" ? "Мәтінді өңдеу" : "Редактирование текста" };
}

export default async function EditTextPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canEditTexts(user)) redirect("/cabinet");

  const { id } = await params;
  const locale = await getServerLocale();
  const db = getDb();

  const [textRow] = await db.select().from(texts).where(eq(texts.id, id)).limit(1);
  if (!textRow || !textRow.currentVersionId) notFound();

  const [verRow] = await db
    .select()
    .from(textVersions)
    .where(eq(textVersions.id, textRow.currentVersionId))
    .limit(1);
  if (!verRow) notFound();

  const annRows = await db
    .select()
    .from(annotations)
    .where(eq(annotations.textVersionId, verRow.id))
    .orderBy(asc(annotations.startOffset));

  return (
    <>
    <TextEditor
      locale={locale}
      mode="edit"
      initial={{
        id: textRow.id,
        slug: textRow.slug,
        genre: textRow.genre,
        isLearningExample: textRow.isLearningExample,
        sourceTitle: textRow.sourceTitle,
        sourceAuthor: textRow.sourceAuthor ?? "",
        sourceBasis: textRow.sourceBasis ?? "",
        status: textRow.status,
        reviewStatus: textRow.reviewStatus,
        titleKk: verRow.titleKk,
        titleRu: verRow.titleRu ?? "",
        summaryKk: verRow.summaryKk,
        summaryRu: verRow.summaryRu,
        bodyKk: verRow.bodyKk,
        annotations: annRows.map((a) => ({
          id: a.id,
          startOffset: a.startOffset,
          endOffset: a.endOffset,
          quote: a.quote,
          deviceType: a.deviceType,
          explanationKk: a.explanationKk,
          explanationRu: a.explanationRu,
          isDisputed: a.isDisputed,
          disputeNoteKk: a.disputeNoteKk,
          disputeNoteRu: a.disputeNoteRu,
        })),
      }}
    />
    </>
  );
}
