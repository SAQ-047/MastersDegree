import type { Metadata } from "next";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  experimentAssignments,
  experimentResponses,
  experimentRounds,
  experiments,
  experimentVariants,
} from "@/db/schema";
import { PARTICIPANT_COOKIE_NAME } from "@/lib/auth";
import { getServerLocale } from "@/lib/locale.server";
import { PAGE_TITLES } from "@/lib/i18n";
import { ParticipationForm } from "@/components/site/ParticipationForm";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.participate[locale] };
}

export default async function ParticipatePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const locale = await getServerLocale();
  const db = getDb();

  const [round] = await db
    .select()
    .from(experimentRounds)
    .where(eq(experimentRounds.inviteToken, token))
    .limit(1);

  if (!round) {
    return (
      <div className="container-narrow" style={{ paddingBlock: "64px" }}>
        <div className="editorial-sheet stack-sm" style={{ padding: "32px" }}>
          <h1>{locale === "kk" ? "Сілтеме табылмады" : "Приглашение не найдено"}</h1>
          <p style={{ color: "var(--ink-muted)" }}>
            {locale === "kk"
              ? "Бұл шақыру сілтемесі жарамсыз немесе жойылған."
              : "Эта ссылка-приглашение недействительна или устарела."}
          </p>
        </div>
      </div>
    );
  }

  const [exp] = await db
    .select()
    .from(experiments)
    .where(eq(experiments.id, round.experimentId))
    .limit(1);

  if (round.status !== "published") {
    return (
      <div className="container-narrow" style={{ paddingBlock: "64px" }}>
        <div className="editorial-sheet stack-sm" style={{ padding: "32px" }}>
          <h1>{locale === "kk" ? "Қатысушылар жинау аяқталды" : "Набор участников закрыт"}</h1>
          <p style={{ color: "var(--ink-muted)" }}>
            {locale === "kk"
              ? "Бұл зерттеу раунды жабылған. Қызығушылығыңыз үшін рақмет."
              : "Этот раунд исследования уже закрыт. Спасибо за интерес к проекту."}
          </p>
        </div>
      </div>
    );
  }

  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(PARTICIPANT_COOKIE_NAME)?.value;

  let initialStimulusKk: string | null = null;
  let alreadySubmitted = false;

  if (sessionToken) {
    const [asgn] = await db
      .select()
      .from(experimentAssignments)
      .where(
        and(
          eq(experimentAssignments.roundId, round.id),
          eq(experimentAssignments.sessionToken, sessionToken)
        )
      )
      .limit(1);

    if (asgn) {
      const [variant] = await db
        .select()
        .from(experimentVariants)
        .where(eq(experimentVariants.id, asgn.variantId))
        .limit(1);
      initialStimulusKk = asgn.exitedAt ? null : (variant?.stimulusKk ?? null);

      const [existingResp] = await db
        .select({ id: experimentResponses.id })
        .from(experimentResponses)
        .where(eq(experimentResponses.assignmentId, asgn.id))
        .limit(1);
      alreadySubmitted = Boolean(existingResp);
    }
  }

  return (
    <div className="container-narrow" style={{ paddingBlock: "48px" }}>
      <ParticipationForm
        locale={locale}
        token={token}
        title={locale === "kk" ? exp.titleKk : exp.titleRu}
        instruction={locale === "kk" ? round.instructionKk : round.instructionRu}
        question={locale === "kk" ? exp.questionKk : exp.questionRu}
        exprLow={locale === "kk" ? round.scaleExpressivenessLowKk : round.scaleExpressivenessLowRu}
        exprHigh={locale === "kk" ? round.scaleExpressivenessHighKk : round.scaleExpressivenessHighRu}
        clarLow={locale === "kk" ? round.scaleClarityLowKk : round.scaleClarityLowRu}
        clarHigh={locale === "kk" ? round.scaleClarityHighKk : round.scaleClarityHighRu}
        initialStimulusKk={initialStimulusKk}
        initialSubmitted={alreadySubmitted}
      />
    </div>
  );
}
