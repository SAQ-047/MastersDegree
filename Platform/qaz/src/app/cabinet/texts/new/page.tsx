import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { canEditTexts, getCurrentUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/locale.server";
import { PAGE_TITLES } from "@/lib/i18n";
import { TextEditor } from "@/components/cabinet/TextEditor";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.newText[locale] };
}

export default async function NewTextPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canEditTexts(user)) redirect("/cabinet");

  const locale = await getServerLocale();

  return (
    <>
    <TextEditor locale={locale} mode="create" />
    </>
  );
}
