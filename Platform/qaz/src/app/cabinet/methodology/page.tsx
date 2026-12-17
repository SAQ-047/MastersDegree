import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { canManageResearch, getCurrentUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/locale.server";
import { getMethodologyNote } from "@/lib/queries";
import { PAGE_TITLES } from "@/lib/i18n";
import { PageHeader } from "@/components/ui/PageHeader";
import { MethodologyContent } from "@/components/site/MethodologyContent";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.methodology[locale] };
}

export default async function CabinetMethodologyPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canManageResearch(user)) redirect("/methodology");

  const locale = await getServerLocale();
  const note = await getMethodologyNote();
  const kk = locale === "kk";

  return (
    <>
      <PageHeader
        crumbsLabel={kk ? "Навигация жолы" : "Навигационная цепочка"}
        crumbs={[
          { label: "Кабинет", href: "/cabinet" },
          { label: kk ? "Әдістеме" : "Методика" },
        ]}
        title={kk ? "Зерттеу әдістемесі" : "Методика исследования"}
        description={
          kk
            ? "Зерттеудің ғылыми негізі. Мұндағы өзгерістер сайттың ашық «Әдістеме» бетінде көрінеді."
            : "Научная основа исследования. Изменения здесь отображаются на открытой странице сайта «Методика»."
        }
      />
      <MethodologyContent locale={locale} note={note} canEdit />
    </>
  );
}
