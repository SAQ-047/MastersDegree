import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { texts } from "@/db/schema";
import { canEditTexts, getCurrentUser } from "@/lib/auth";

const bodySchema = z.object({ archived: z.boolean() });

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!canEditTexts(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { id } = await context.params;
  const db = getDb();
  const [row] = await db.select({ id: texts.id }).from(texts).where(eq(texts.id, id)).limit(1);
  if (!row) {
    return NextResponse.json({ error: "Text not found" }, { status: 404 });
  }

  await db
    .update(texts)
    .set(
      parsed.data.archived
        ? { archivedAt: new Date(), status: "draft", updatedAt: new Date() }
        : { archivedAt: null, updatedAt: new Date() }
    )
    .where(eq(texts.id, id));

  return NextResponse.json({ ok: true });
}
