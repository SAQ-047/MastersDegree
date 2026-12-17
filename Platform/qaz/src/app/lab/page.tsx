import type { Metadata } from "next";
import { getServerLocale } from "@/lib/locale.server";
import { PAGE_TITLES } from "@/lib/i18n";
import { listPublishedLabScenarios, listPublishedTexts } from "@/lib/queries";
import { LabComparison } from "@/components/site/LabComparison";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.lab[locale] };
}

export default async function LabPage() {
  const locale = await getServerLocale();
  const scenarios = await listPublishedLabScenarios();
  const libraryTrio = await listPublishedTexts({ theme: "library_opening" });

  return (
    <div className="container" style={{ paddingBlock: "40px" }}>
      <LabComparison locale={locale} scenarios={scenarios} libraryTrio={libraryTrio} />
    </div>
  );
}
