import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  experimentResponses,
  experimentRounds,
  experiments,
  experimentVariants,
} from "@/db/schema";
import { canAccessExperiment, getCurrentUser } from "@/lib/auth";
import { buildRoundCsv } from "@/lib/research";

export async function GET(
  _request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roundId } = await context.params;
  const db = getDb();

  const [round] = await db
    .select()
    .from(experimentRounds)
    .where(eq(experimentRounds.id, roundId))
    .limit(1);
  if (!round) {
    return NextResponse.json({ error: "Round not found" }, { status: 404 });
  }

  const [exp] = await db
    .select()
    .from(experiments)
    .where(eq(experiments.id, round.experimentId))
    .limit(1);
  if (!exp || !canAccessExperiment(user, exp.ownerId, exp.isDemo)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const variants = await db
    .select()
    .from(experimentVariants)
    .where(eq(experimentVariants.roundId, round.id));
  const variantMap = new Map(variants.map((v) => [v.id, v]));

  const responses = await db
    .select()
    .from(experimentResponses)
    .where(eq(experimentResponses.roundId, round.id))
    .orderBy(asc(experimentResponses.submittedAt));

  const csv = buildRoundCsv(
    responses.map((r) => {
      const v = variantMap.get(r.variantId)!;
      return {
        roundId: round.id,
        roundNumber: round.roundNumber,
        isDemo: round.isDemo || r.isDemo,
        variantCode: v.code,
        hasMetaphor: v.hasMetaphor,
        hasRepetition: v.hasRepetition,
        expressivenessScore: r.expressivenessScore,
        clarityScore: r.clarityScore,
        submittedAt: r.submittedAt.toISOString(),
      };
    })
  );

  const safeSlug = exp.slug.replace(/[^a-z0-9-]/gi, "_");
  const filename = `${safeSlug}-round-${round.roundNumber}${round.isDemo ? "-demo" : ""}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
