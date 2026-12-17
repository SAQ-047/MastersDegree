"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Locale } from "@/lib/i18n";
import { UI_TEXT, t } from "@/lib/i18n";
import type { SessionUser } from "@/lib/auth";
import { UserMenu } from "@/components/layout/UserMenu";

interface SiteHeaderProps {
  locale: Locale;
  user: SessionUser | null;
}

export function SiteHeader({ locale, user }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const isParticipantFlow = pathname?.startsWith("/participate/");

  async function switchLocale(nextLocale: Locale) {
    if (nextLocale === locale) return;
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: nextLocale }),
    });
    startTransition(() => {
      router.refresh();
    });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    startTransition(() => {
      router.push("/");
      router.refresh();
    });
  }

  const navItems = [
    { href: "/texts", label: t(UI_TEXT.nav.texts, locale) },
    { href: "/lab", label: t(UI_TEXT.nav.lab, locale) },
    { href: "/exercises", label: t(UI_TEXT.nav.exercises, locale) },
  ];

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="brand-link">
          <span className="brand-mark" aria-hidden="true" />
          <span>QazStyle Lab</span>
        </Link>

        {!isParticipantFlow && (
          <nav aria-label={locale === "kk" ? "Негізгі навигация" : "Основная навигация"} className="site-nav">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="nav-link"
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="header-controls">
          <div className="lang-switcher" role="group" aria-label={locale === "kk" ? "Интерфейс тілі" : "Язык интерфейса"}>
            <button
              type="button"
              className="lang-btn"
              aria-pressed={locale === "kk"}
              disabled={isPending}
              onClick={() => switchLocale("kk")}
            >
              ҚАЗ
            </button>
            <button
              type="button"
              className="lang-btn"
              aria-pressed={locale === "ru"}
              disabled={isPending}
              onClick={() => switchLocale("ru")}
            >
              РУС
            </button>
          </div>

          {!isParticipantFlow &&
            (user ? (
              <UserMenu locale={locale} user={user} disabled={isPending} onLogout={handleLogout} />
            ) : (
              <Link href="/login" className="btn btn-secondary btn-sm">
                {t(UI_TEXT.nav.login, locale)}
              </Link>
            ))}
        </div>
      </div>
    </header>
  );
}
