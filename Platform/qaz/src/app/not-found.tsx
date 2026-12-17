import Link from "next/link";
import { getServerLocale } from "@/lib/locale.server";

export default async function NotFound() {
  const locale = await getServerLocale();
  return (
    <div className="container-narrow" style={{ paddingBlock: "72px" }}>
      <section className="editorial-sheet stack-sm" style={{ padding: "32px" }}>
        <span className="eyebrow">404</span>
        <h1>{locale === "kk" ? "Бет табылмады" : "Страница не найдена"}</h1>
        <p style={{ color: "var(--ink-muted)" }}>
          {locale === "kk"
            ? "Сұралған материал жарияланбаған немесе мекенжайы өзгерген болуы мүмкін."
            : "Запрошенный материал не опубликован или адрес изменился."}
        </p>
        <div>
          <Link href="/" className="btn btn-primary">
            {locale === "kk" ? "Басты бетке оралу" : "Вернуться на главную"}
          </Link>
        </div>
      </section>
    </div>
  );
}
