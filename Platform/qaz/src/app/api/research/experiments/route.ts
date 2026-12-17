import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { experimentRounds, experiments, experimentVariants } from "@/db/schema";
import { canManageResearch, getCurrentUser } from "@/lib/auth";

const createExperimentSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(90)
    .regex(/^[a-z0-9-]+$/),
  titleKk: z.string().min(3),
  titleRu: z.string().min(3),
  hypothesisKk: z.string().min(5),
  hypothesisRu: z.string().min(5),
  genre: z.enum(["artistic", "publicistic", "educational"]),
  audienceKk: z.string().min(2),
  audienceRu: z.string().min(2),
  questionKk: z.string().min(5),
  questionRu: z.string().min(5),
  criteriaKk: z.string().min(3),
  criteriaRu: z.string().min(3),
  instructionKk: z.string().min(5),
  instructionRu: z.string().min(5),
  variants: z.object({
    "00": z.string().min(10),
    "10": z.string().min(10),
    "01": z.string().min(10),
    "11": z.string().min(10),
  }),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!canManageResearch(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }

  try {
    const parsed = createExperimentSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const existing = await db
      .select({ id: experiments.id })
      .from(experiments)
      .where(eq(experiments.slug, d.slug))
      .limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
    }

    const [exp] = await db
      .insert(experiments)
      .values({
        slug: d.slug,
        titleKk: d.titleKk,
        titleRu: d.titleRu,
        hypothesisKk: d.hypothesisKk,
        hypothesisRu: d.hypothesisRu,
        genre: d.genre,
        audienceKk: d.audienceKk,
        audienceRu: d.audienceRu,
        questionKk: d.questionKk,
        questionRu: d.questionRu,
        criteriaKk: d.criteriaKk,
        criteriaRu: d.criteriaRu,
        ownerId: user!.id,
        isDemo: false,
      })
      .returning();

    const [round] = await db
      .insert(experimentRounds)
      .values({
        experimentId: exp.id,
        roundNumber: 1,
        status: "draft",
        isDemo: false,
        instructionKk: d.instructionKk,
        instructionRu: d.instructionRu,
      })
      .returning();

    await db.insert(experimentVariants).values([
      { roundId: round.id, code: "00", hasMetaphor: false, hasRepetition: false, stimulusKk: d.variants["00"] },
      { roundId: round.id, code: "10", hasMetaphor: true, hasRepetition: false, stimulusKk: d.variants["10"] },
      { roundId: round.id, code: "01", hasMetaphor: false, hasRepetition: true, stimulusKk: d.variants["01"] },
      { roundId: round.id, code: "11", hasMetaphor: true, hasRepetition: true, stimulusKk: d.variants["11"] },
    ]);

    return NextResponse.json({ ok: true, id: exp.id, roundId: round.id }, { status: 201 });
  } catch (err) {
    console.error("POST /api/research/experiments error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
