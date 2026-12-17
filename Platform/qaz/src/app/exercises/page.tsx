import type { Metadata } from "next";
import { getServerLocale } from "@/lib/locale.server";
import { PAGE_TITLES } from "@/lib/i18n";
import { listPublishedExercises } from "@/lib/queries";
import { ExercisePractice } from "@/components/site/ExercisePractice";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.exercises[locale] };
}

export default async function ExercisesPage() {
  const locale = await getServerLocale();
  const items = await listPublishedExercises();

  return (
    <div className="container" style={{ paddingBlock: "40px" }}>
      <ExercisePractice locale={locale} items={items} />
    </div>
  );
}
