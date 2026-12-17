import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { annotations, experiments, texts, textVersions } from "@/db/schema";
import { canEditTexts, getCurrentUser } from "@/lib/auth";
import { normalizeTextForOffsets, validateAnnotationRange } from "@/lib/annotations";

const annotationInputSchema = z.object({
  startOffset: z.number().int().min(0),
  endOffset: z.number().int().min(1),
  quote: z.string().min(1),
  deviceType: z.enum(["metaphor", "epithet", "repetition", "rhetorical_question"]),
  explanationKk: z.string().min(3),
  explanationRu: z.string().min(3),
  isDisputed: z.boolean().optional(),
  disputeNoteKk: z.string().nullable().optional(),
  disputeNoteRu: z.string().nullable().optional(),
});

const updateTextSchema = z.object({
  genre: z.enum(["artistic", "publicistic", "educational"]),
  isLearningExample: z.boolean(),
  sourceTitle: z.string().min(2),
  sourceAuthor: z.string().nullable().optional(),
  sourceBasis: z.string().nullable().optional(),
  status: z.enum(["draft", "published"]),
  reviewStatus: z.enum(["draft", "in_review", "verified"]),
  titleKk: z.string().min(2),
  titleRu: z.string().nullable().optional(),
  summaryKk: z.string().min(5),
  summaryRu: z.string().min(5),
  bodyKk: z.string().min(20),
  annotations: z.array(annotationInputSchema),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!canEditTexts(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }

  const { id } = await context.params;
  const parsed = updateTextSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const bodyNormalized = normalizeTextForOffsets(data.bodyKk);

  for (const ann of data.annotations) {
    const check = validateAnnotationRange(bodyNormalized, ann);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
  }

  if (data.status === "published" && data.annotations.length === 0) {
    return NextResponse.json(
      { error: "Published text requires at least one valid annotation." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [existingText] = await db.select().from(texts).where(eq(texts.id, id)).limit(1);
  if (!existingText || !existingText.currentVersionId) {
    return NextResponse.json({ error: "Text not found" }, { status: 404 });
  }

  if (existingText.archivedAt && data.status === "published") {
    return NextResponse.json({ error: "Text is archived." }, { status: 409 });
  }

  const [currentVer] = await db
    .select()
    .from(textVersions)
    .where(eq(textVersions.id, existingText.currentVersionId))
    .limit(1);

  if (!currentVer) {
    return NextResponse.json({ error: "Version not found" }, { status: 404 });
  }

  const pinnedByExperiment = await db
    .select({ id: experiments.id })
    .from(experiments)
    .where(eq(experiments.sourceTextVersionId, currentVer.id))
    .limit(1);

  const bodyChanged = currentVer.bodyKk !== bodyNormalized || currentVer.titleKk !== data.titleKk;
  let targetVersionId = currentVer.id;

  if (pinnedByExperiment.length > 0 && bodyChanged) {
    const [newVer] = await db
      .insert(textVersions)
      .values({
        textId: existingText.id,
        versionNumber: currentVer.versionNumber + 1,
        titleKk: data.titleKk,
        titleRu: data.titleRu ?? null,
        summaryKk: data.summaryKk,
        summaryRu: data.summaryRu,
        bodyKk: bodyNormalized,
        isPublished: data.status === "published",
        createdById: user!.id,
      })
      .returning();
    targetVersionId = newVer.id;
  } else {
    await db
      .update(textVersions)
      .set({
        titleKk: data.titleKk,
        titleRu: data.titleRu ?? null,
        summaryKk: data.summaryKk,
        summaryRu: data.summaryRu,
        bodyKk: bodyNormalized,
        isPublished: data.status === "published",
      })
      .where(eq(textVersions.id, currentVer.id));

    await db.delete(annotations).where(eq(annotations.textVersionId, currentVer.id));
  }

  if (data.annotations.length > 0) {
    await db.insert(annotations).values(
      data.annotations.map((ann) => ({
        textVersionId: targetVersionId,
        startOffset: ann.startOffset,
        endOffset: ann.endOffset,
        quote: ann.quote,
        deviceType: ann.deviceType,
        explanationKk: ann.explanationKk,
        explanationRu: ann.explanationRu,
        isDisputed: ann.isDisputed ?? false,
        disputeNoteKk: ann.disputeNoteKk ?? null,
        disputeNoteRu: ann.disputeNoteRu ?? null,
      }))
    );
  }

  await db
    .update(texts)
    .set({
      genre: data.genre,
      isLearningExample: data.isLearningExample,
      sourceTitle: data.sourceTitle,
      sourceAuthor: data.sourceAuthor ?? null,
      sourceBasis: data.sourceBasis ?? null,
      status: data.status,
      reviewStatus: data.reviewStatus,
      currentVersionId: targetVersionId,
      updatedAt: new Date(),
    })
    .where(eq(texts.id, existingText.id));

  return NextResponse.json({
    ok: true,
    id: existingText.id,
    slug: existingText.slug,
    versionId: targetVersionId,
  });
}
