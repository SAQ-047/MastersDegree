import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { experimentRounds, experiments } from "@/db/schema";
import { canEditExperiment, getCurrentUser } from "@/lib/auth";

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

  if (round.status !== "published") {
    return NextResponse.json({ error: "Only published rounds can be closed." }, { status: 409 });
  }

  await db
    .update(experimentRounds)
    .set({
      status: "closed",
      closedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(experimentRounds.id, round.id));

  return NextResponse.json({ ok: true });
}
