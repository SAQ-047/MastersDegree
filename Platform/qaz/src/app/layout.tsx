import type { Metadata } from "next";
import "@/styles/base.css";
import "@/styles/layout.css";
import "@/styles/components.css";
import "@/styles/reader.css";
import "@/styles/home.css";
import "@/styles/cabinet.css";
import { getServerLocale } from "@/lib/locale.server";
import { THESIS_TITLES } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return {
    title: {
      default:
        locale === "kk"
          ? "QazStyle Lab — Қазақ тілі стилистикасының зертханасы"
          : "QazStyle Lab — лаборатория стилистики казахского языка",
      template: "%s · QazStyle Lab",
    },
    description: THESIS_TITLES[locale],
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();
  const user = await getCurrentUser();

  return (
    <html lang={locale}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600;700&family=Noto+Serif:wght@400;600;700&display=swap"
        />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          {locale === "kk" ? "Негізгі мазмұнға өту" : "Перейти к основному содержанию"}
        </a>
        <SiteHeader locale={locale} user={user} />
        <main id="main-content">{children}</main>
        <SiteFooter locale={locale} />
      </body>
    </html>
  );
}
