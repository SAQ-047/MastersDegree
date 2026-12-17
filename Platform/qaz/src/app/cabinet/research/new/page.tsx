import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { canManageResearch, getCurrentUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/locale.server";
import { PAGE_TITLES } from "@/lib/i18n";
import { NewExperimentForm } from "@/components/cabinet/NewExperimentForm";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.newExperiment[locale] };
}

export default async function NewExperimentPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canManageResearch(user)) redirect("/cabinet");

  const locale = await getServerLocale();

  return (
    <>
    <NewExperimentForm locale={locale} />
    </>
  );
}
