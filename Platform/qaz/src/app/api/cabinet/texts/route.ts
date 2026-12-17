import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { annotations, texts, textVersions } from "@/db/schema";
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

const createTextSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(90)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase latin letters, digits, or hyphens"),
  genre: z.enum(["artistic", "publicistic", "educational"]),
  isLearningExample: z.boolean().default(true),
  sourceTitle: z.string().min(2),
  sourceAuthor: z.string().nullable().optional(),
  sourceBasis: z.string().nullable().optional(),
  status: z.enum(["draft", "published"]).default("draft"),
  reviewStatus: z.enum(["draft", "in_review", "verified"]).default("draft"),
  titleKk: z.string().min(2),
  titleRu: z.string().nullable().optional(),
  summaryKk: z.string().min(5),
  summaryRu: z.string().min(5),
  bodyKk: z.string().min(20),
  annotations: z.array(annotationInputSchema).default([]),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!canEditTexts(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }

  try {
    const parsed = createTextSchema.safeParse(await request.json());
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
        { error: "Published text must include at least one valid annotation." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existingSlug = await db
      .select({ id: texts.id })
      .from(texts)
      .where(eq(texts.slug, data.slug))
      .limit(1);
    if (existingSlug.length > 0) {
      return NextResponse.json({ error: "Slug already exists." }, { status: 409 });
    }

    const [createdText] = await db
      .insert(texts)
      .values({
        slug: data.slug,
        genre: data.genre,
        isLearningExample: data.isLearningExample,
        sourceTitle: data.sourceTitle,
        sourceAuthor: data.sourceAuthor ?? null,
        sourceBasis: data.sourceBasis ?? null,
        status: data.status,
        reviewStatus: data.reviewStatus,
        authorId: user!.id,
      })
      .returning();

    const [createdVer] = await db
      .insert(textVersions)
      .values({
        textId: createdText.id,
        versionNumber: 1,
        titleKk: data.titleKk,
        titleRu: data.titleRu ?? null,
        summaryKk: data.summaryKk,
        summaryRu: data.summaryRu,
        bodyKk: bodyNormalized,
        isPublished: data.status === "published",
        createdById: user!.id,
      })
      .returning();

    await db
      .update(texts)
      .set({ currentVersionId: createdVer.id })
      .where(eq(texts.id, createdText.id));

    if (data.annotations.length > 0) {
      await db.insert(annotations).values(
        data.annotations.map((ann) => ({
          textVersionId: createdVer.id,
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

    return NextResponse.json({ ok: true, id: createdText.id, slug: createdText.slug }, { status: 201 });
  } catch (err) {
    console.error("POST /api/cabinet/texts error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
