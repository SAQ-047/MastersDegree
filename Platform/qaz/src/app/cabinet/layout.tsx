import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/locale.server";
import { CabinetNav } from "@/components/cabinet/CabinetNav";

export default async function CabinetLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = await getServerLocale();

  return (
    <div className="container cab-page">
      <div className="cab-shell">
        <CabinetNav locale={locale} user={user} />
        <div className="cab-main">{children}</div>
      </div>
    </div>
  );
}
