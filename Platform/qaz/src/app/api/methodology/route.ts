import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { methodologyNotes } from "@/db/schema";
import { canManageResearch, getCurrentUser } from "@/lib/auth";

const updateSchema = z.object({
  operationalizationKk: z.string().min(10),
  operationalizationRu: z.string().min(10),
  hypothesesKk: z.string().min(10),
  hypothesesRu: z.string().min(10),
  interpretationLimitsKk: z.string().min(10),
  interpretationLimitsRu: z.string().min(10),
});

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!canManageResearch(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }

  try {
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const db = getDb();
    await db
      .update(methodologyNotes)
      .set({
        ...parsed.data,
        updatedById: user!.id,
        updatedAt: new Date(),
      })
      .where(eq(methodologyNotes.slug, "main"));

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
