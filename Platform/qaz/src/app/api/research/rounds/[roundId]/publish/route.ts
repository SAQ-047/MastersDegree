import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { experimentRounds, experiments, experimentVariants } from "@/db/schema";
import { canEditExperiment, generateOpaqueToken, getCurrentUser } from "@/lib/auth";

export async function POST(
  _request: Request,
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
    return NextResponse.json({ error: "Round is already published or closed." }, { status: 409 });
  }

  const variants = await db
    .select()
    .from(experimentVariants)
    .where(eq(experimentVariants.roundId, round.id));

  if (variants.length !== 4 || variants.some((v) => v.stimulusKk.trim().length < 10)) {
    return NextResponse.json(
      { error: "All four variants (00, 10, 01, 11) must be filled before publishing." },
      { status: 400 }
    );
  }

  const inviteToken = round.inviteToken ?? generateOpaqueToken(16);
  await db
    .update(experimentRounds)
    .set({
      status: "published",
      inviteToken,
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(experimentRounds.id, round.id));

  return NextResponse.json({ ok: true, inviteToken });
}
