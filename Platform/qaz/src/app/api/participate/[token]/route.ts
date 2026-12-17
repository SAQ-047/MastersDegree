import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  experimentAssignments,
  experimentResponses,
  experimentRounds,
  experimentVariants,
} from "@/db/schema";
import { generateOpaqueToken, PARTICIPANT_COOKIE_NAME } from "@/lib/auth";
import { selectNextBlockOf4Code } from "@/lib/research";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("consent") }),
  z.object({ action: z.literal("exit") }),
  z.object({
    action: z.literal("submit"),
    expressivenessScore: z.number().int().min(1).max(5),
    clarityScore: z.number().int().min(1).max(5),
  }),
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const parsed = actionSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const db = getDb();
  const [round] = await db
    .select()
    .from(experimentRounds)
    .where(eq(experimentRounds.inviteToken, token))
    .limit(1);

  if (!round) {
    return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
  }

  if (round.status !== "published") {
    return NextResponse.json({ error: "Enrollment is closed" }, { status: 410 });
  }

  const cookieStore = await cookies();
  let sessionToken = cookieStore.get(PARTICIPANT_COOKIE_NAME)?.value;
  let needSetCookie = false;
  if (!sessionToken) {
    sessionToken = generateOpaqueToken(18);
    needSetCookie = true;
  }

  const variants = await db
    .select()
    .from(experimentVariants)
    .where(eq(experimentVariants.roundId, round.id));
  const variantByCode = new Map(variants.map((v) => [v.code, v]));
  const variantById = new Map(variants.map((v) => [v.id, v]));

  let [assignment] = await db
    .select()
    .from(experimentAssignments)
    .where(
      and(
        eq(experimentAssignments.roundId, round.id),
        eq(experimentAssignments.sessionToken, sessionToken)
      )
    )
    .limit(1);

  const attachCookie = (res: NextResponse) => {
    if (needSetCookie && sessionToken) {
      res.cookies.set(PARTICIPANT_COOKIE_NAME, sessionToken, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return res;
  };

  if (parsed.data.action === "consent") {
    if (!assignment) {
      const existingAssignments = await db
        .select({
          variantId: experimentAssignments.variantId,
          blockIndex: experimentAssignments.blockIndex,
        })
        .from(experimentAssignments)
        .where(eq(experimentAssignments.roundId, round.id));

      const mapped = existingAssignments
        .map((a) => {
          const v = variantById.get(a.variantId);
          return v ? { code: v.code, blockIndex: a.blockIndex } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const picked = selectNextBlockOf4Code(mapped);
      const chosenVariant = variantByCode.get(picked.code) ?? variants[0];

      try {
        [assignment] = await db
          .insert(experimentAssignments)
          .values({
            roundId: round.id,
            variantId: chosenVariant.id,
            sessionToken,
            blockIndex: picked.blockIndex,
            consentedAt: new Date(),
          })
          .returning();
      } catch {
        [assignment] = await db
          .select()
          .from(experimentAssignments)
          .where(
            and(
              eq(experimentAssignments.roundId, round.id),
              eq(experimentAssignments.sessionToken, sessionToken)
            )
          )
          .limit(1);
      }
    } else if (assignment.exitedAt) {
      await db
        .update(experimentAssignments)
        .set({ consentedAt: new Date(), exitedAt: null })
        .where(eq(experimentAssignments.id, assignment.id));
    }

    const assignedVariant = variantById.get(assignment.variantId)!;
    const [existingResponse] = await db
      .select({ id: experimentResponses.id })
      .from(experimentResponses)
      .where(eq(experimentResponses.assignmentId, assignment.id))
      .limit(1);

    return attachCookie(
      NextResponse.json({
        ok: true,
        stimulusKk: assignedVariant.stimulusKk,
        alreadySubmitted: Boolean(existingResponse),
      })
    );
  }

  if (parsed.data.action === "exit") {
    if (assignment) {
      await db
        .update(experimentAssignments)
        .set({ exitedAt: new Date() })
        .where(eq(experimentAssignments.id, assignment.id));
    }
    return attachCookie(NextResponse.json({ ok: true, exited: true }));
  }

  if (!assignment) {
    return NextResponse.json(
      { error: "Consent and variant assignment are required before submitting." },
      { status: 400 }
    );
  }

  const [existingResponse] = await db
    .select()
    .from(experimentResponses)
    .where(eq(experimentResponses.assignmentId, assignment.id))
    .limit(1);

  if (existingResponse) {
    return attachCookie(
      NextResponse.json({
        ok: true,
        alreadySubmitted: true,
        message: "Response already recorded for this assignment.",
      })
    );
  }

  if (assignment.exitedAt) {
    return attachCookie(
      NextResponse.json(
        { error: "Participation was withdrawn. Consent again before submitting." },
        { status: 409 }
      )
    );
  }

  try {
    await db.insert(experimentResponses).values({
      roundId: round.id,
      variantId: assignment.variantId,
      assignmentId: assignment.id,
      expressivenessScore: parsed.data.expressivenessScore,
      clarityScore: parsed.data.clarityScore,
      isDemo: round.isDemo,
    });
  } catch {
    return attachCookie(
      NextResponse.json({
        ok: true,
        alreadySubmitted: true,
      })
    );
  }

  return attachCookie(NextResponse.json({ ok: true, submitted: true }, { status: 201 }));
}
