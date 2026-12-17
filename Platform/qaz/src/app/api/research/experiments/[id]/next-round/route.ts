import { NextResponse } from "next/server";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { experimentRounds, experiments, experimentVariants } from "@/db/schema";
import { canEditExperiment, getCurrentUser } from "@/lib/auth";

const nextRoundSchema = z.object({
  changeSummaryKk: z.string().min(5),
  changeSummaryRu: z.string().min(5),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const db = getDb();

  const [exp] = await db.select().from(experiments).where(eq(experiments.id, id)).limit(1);
  if (!exp || !canEditExperiment(user, exp.ownerId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (exp.archivedAt) {
    return NextResponse.json({ error: "Experiment is archived." }, { status: 409 });
  }

  const parsed = nextRoundSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide change summary in Kazakh and Russian." }, { status: 400 });
  }

  const [latestRound] = await db
    .select()
    .from(experimentRounds)
    .where(eq(experimentRounds.experimentId, exp.id))
    .orderBy(desc(experimentRounds.roundNumber))
    .limit(1);

  if (!latestRound) {
    return NextResponse.json({ error: "No base round found" }, { status: 404 });
  }

  const prevVariants = await db
    .select()
    .from(experimentVariants)
    .where(eq(experimentVariants.roundId, latestRound.id));

  const [newRound] = await db
    .insert(experimentRounds)
    .values({
      experimentId: exp.id,
      roundNumber: latestRound.roundNumber + 1,
      status: "draft",
      isDemo: false,
      changeSummaryKk: parsed.data.changeSummaryKk,
      changeSummaryRu: parsed.data.changeSummaryRu,
      instructionKk: latestRound.instructionKk,
      instructionRu: latestRound.instructionRu,
    })
    .returning();

  await db.insert(experimentVariants).values(
    prevVariants.map((v) => ({
      roundId: newRound.id,
      code: v.code,
      hasMetaphor: v.hasMetaphor,
      hasRepetition: v.hasRepetition,
      stimulusKk: v.stimulusKk,
    }))
  );

  return NextResponse.json({ ok: true, roundId: newRound.id, roundNumber: newRound.roundNumber }, { status: 201 });
}
