import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { asc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  experimentAssignments,
  experimentResponses,
  experimentRounds,
  experiments,
  experimentVariants,
  type VariantCode,
} from "@/db/schema";
import { canAccessExperiment, canEditExperiment, getCurrentUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/locale.server";
import { computeScaleSummary } from "@/lib/research";
import { ExperimentDetail } from "@/components/cabinet/ExperimentDetail";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const locale = await getServerLocale();
  const { id } = await params;
  const fallback = locale === "kk" ? "Зерттеу" : "Исследование";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { title: fallback };
  const [row] = await getDb()
    .select({ titleKk: experiments.titleKk, titleRu: experiments.titleRu })
    .from(experiments)
    .where(eq(experiments.id, id))
    .limit(1);
  return { title: row ? (locale === "kk" ? row.titleKk : row.titleRu) : fallback };
}

export default async function ExperimentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const locale = await getServerLocale();
  const db = getDb();

  const [exp] = await db.select().from(experiments).where(eq(experiments.id, id)).limit(1);
  if (!exp) notFound();
  if (!canAccessExperiment(user, exp.ownerId, exp.isDemo)) {
    redirect("/cabinet/research");
  }

  const rounds = await db
    .select()
    .from(experimentRounds)
    .where(eq(experimentRounds.experimentId, exp.id))
    .orderBy(asc(experimentRounds.roundNumber));

  const roundIds = rounds.map((r) => r.id);
  const allVariants =
    roundIds.length > 0
      ? await db
          .select()
          .from(experimentVariants)
          .where(inArray(experimentVariants.roundId, roundIds))
      : [];
  const allAssignments =
    roundIds.length > 0
      ? await db
          .select()
          .from(experimentAssignments)
          .where(inArray(experimentAssignments.roundId, roundIds))
      : [];
  const allResponses =
    roundIds.length > 0
      ? await db
          .select()
          .from(experimentResponses)
          .where(inArray(experimentResponses.roundId, roundIds))
      : [];

  const variantMap = new Map(allVariants.map((v) => [v.id, v]));

  const serializedRounds = rounds.map((r) => {
    const rVariants = allVariants.filter((v) => v.roundId === r.id);
    const variantsObj: Record<VariantCode, string> = {
      "00": rVariants.find((v) => v.code === "00")?.stimulusKk ?? "",
      "10": rVariants.find((v) => v.code === "10")?.stimulusKk ?? "",
      "01": rVariants.find((v) => v.code === "01")?.stimulusKk ?? "",
      "11": rVariants.find((v) => v.code === "11")?.stimulusKk ?? "",
    };

    const rAssignments = allAssignments.filter((a) => a.roundId === r.id);
    const rResponses = allResponses
      .filter((resp) => resp.roundId === r.id && resp.isDemo === r.isDemo)
      .map((resp) => ({
        variantCode: variantMap.get(resp.variantId)?.code ?? ("00" as VariantCode),
        expressivenessScore: resp.expressivenessScore,
        clarityScore: resp.clarityScore,
      }));

    return {
      id: r.id,
      roundNumber: r.roundNumber,
      status: r.status,
      isDemo: r.isDemo,
      inviteToken: r.inviteToken,
      changeSummaryKk: r.changeSummaryKk,
      changeSummaryRu: r.changeSummaryRu,
      instructionKk: r.instructionKk,
      instructionRu: r.instructionRu,
      variants: variantsObj,
      assignmentCount: rAssignments.length,
      completionCount: rResponses.length,
      expressiveness: computeScaleSummary(rResponses, "expressivenessScore"),
      clarity: computeScaleSummary(rResponses, "clarityScore"),
    };
  });

  const canEdit = canEditExperiment(user, exp.ownerId);

  return (
    <>
    <ExperimentDetail
      locale={locale}
      canEdit={canEdit}
      experiment={{
        id: exp.id,
        titleKk: exp.titleKk,
        titleRu: exp.titleRu,
        hypothesisKk: exp.hypothesisKk,
        hypothesisRu: exp.hypothesisRu,
        genre: exp.genre,
        audienceKk: exp.audienceKk,
        audienceRu: exp.audienceRu,
        isDemo: exp.isDemo,
        archived: Boolean(exp.archivedAt),
      }}
      rounds={serializedRounds}
    />
    </>
  );
}
