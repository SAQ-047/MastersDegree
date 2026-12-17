import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { experimentRounds, experiments, experimentVariants, type VariantCode } from "@/db/schema";
import { canEditExperiment, getCurrentUser } from "@/lib/auth";

const patchRoundSchema = z.object({
  instructionKk: z.string().min(5),
  instructionRu: z.string().min(5),
  changeSummaryKk: z.string().nullable().optional(),
  changeSummaryRu: z.string().nullable().optional(),
  variants: z.object({
    "00": z.string().min(10),
    "10": z.string().min(10),
    "01": z.string().min(10),
    "11": z.string().min(10),
  }),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { roundId } = await context.params;
  const db = getDb();

  const [round] = await db
    .select()
    .from(experimentRounds)
    .where(eq(experimentRounds.id, roundId))
    .limit(1);
  if (!round) return NextResponse.json({ error: "Round not found" }, { status: 404 });

  const [exp] = await db
    .select()
    .from(experiments)
    .where(eq(experiments.id, round.experimentId))
    .limit(1);
  if (!exp || !canEditExperiment(user, exp.ownerId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (round.status !== "draft") {
    return NextResponse.json(
      { error: "Published or closed rounds are locked. Create a new round instead." },
      { status: 409 }
    );
  }

  const parsed = patchRoundSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  await db
    .update(experimentRounds)
    .set({
      instructionKk: parsed.data.instructionKk,
      instructionRu: parsed.data.instructionRu,
      changeSummaryKk: parsed.data.changeSummaryKk ?? null,
      changeSummaryRu: parsed.data.changeSummaryRu ?? null,
      updatedAt: new Date(),
    })
    .where(eq(experimentRounds.id, round.id));

  for (const code of ["00", "10", "01", "11"] as VariantCode[]) {
    await db
      .update(experimentVariants)
      .set({ stimulusKk: parsed.data.variants[code] })
      .where(
        and(eq(experimentVariants.roundId, round.id), eq(experimentVariants.code, code))
      );
  }

  return NextResponse.json({ ok: true });
}
