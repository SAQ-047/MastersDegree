import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { experimentRounds, experiments } from "@/db/schema";
import { canEditExperiment, getCurrentUser } from "@/lib/auth";

const bodySchema = z.object({ archived: z.boolean() });

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { id } = await context.params;
  const db = getDb();
  const [exp] = await db.select().from(experiments).where(eq(experiments.id, id)).limit(1);
  if (!exp) {
    return NextResponse.json({ error: "Experiment not found" }, { status: 404 });
  }
  if (!canEditExperiment(user, exp.ownerId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (parsed.data.archived) {
    const [open] = await db
      .select({ id: experimentRounds.id })
      .from(experimentRounds)
      .where(and(eq(experimentRounds.experimentId, id), eq(experimentRounds.status, "published")))
      .limit(1);
    if (open) {
      return NextResponse.json(
        { error: "Close the open round before archiving." },
        { status: 409 }
      );
    }
  }

  await db
    .update(experiments)
    .set({ archivedAt: parsed.data.archived ? new Date() : null, updatedAt: new Date() })
    .where(eq(experiments.id, id));

  return NextResponse.json({ ok: true });
}
