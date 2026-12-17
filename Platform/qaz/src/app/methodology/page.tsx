import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerLocale } from "@/lib/locale.server";
import { canManageResearch, getCurrentUser } from "@/lib/auth";
import { getMethodologyNote } from "@/lib/queries";
import { PAGE_TITLES } from "@/lib/i18n";
import { MethodologyContent } from "@/components/site/MethodologyContent";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.methodology[locale] };
}

export default async function MethodologyPage() {
  const locale = await getServerLocale();
  const user = await getCurrentUser();
  if (canManageResearch(user)) redirect("/cabinet/methodology");
  const note = await getMethodologyNote();

  return (
    <div className="container" style={{ paddingBlock: "40px" }}>
      <div className="container-narrow stack-lg" style={{ paddingInline: 0 }}>
        <header className="stack-sm">
          <span className="eyebrow">
            {locale === "kk" ? "Ғылыми-әдістемелік негіз" : "Научно-методическая основа"}
          </span>
          <h1 style={{ fontSize: "clamp(1.875rem, 3vw, 2.5rem)" }}>
            {locale === "kk" ? "Зерттеу әдістемесі" : "Методика исследования"}
          </h1>
        </header>

        <MethodologyContent locale={locale} note={note} canEdit={false} />
      </div>
    </div>
  );
}
