import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerLocale } from "@/lib/locale.server";
import { PAGE_TITLES } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.login[locale] };
}

export default async function LoginPage() {
  const locale = await getServerLocale();
  const user = await getCurrentUser();
  if (user) {
    redirect("/cabinet");
  }

  return (
    <div className="container auth-page">
      <div className="auth-card">
        <LoginForm locale={locale} />
      </div>
    </div>
  );
}
