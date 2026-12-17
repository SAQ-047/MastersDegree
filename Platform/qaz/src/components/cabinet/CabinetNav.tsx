"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import type { SessionUser } from "@/lib/auth";
import { ROLE_LABELS, type Locale } from "@/lib/i18n";
import { initialsOf } from "@/components/layout/UserMenu";
import { IconBook, IconFlask, IconGlobe, IconHome, IconLogout, IconText } from "@/components/ui/Icons";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  match: (path: string) => boolean;
}

export function CabinetNav({ locale, user }: { locale: Locale; user: SessionUser }) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const kk = locale === "kk";

  const canTexts = user.role === "teacher" || user.role === "admin";
  const canResearch = user.role === "researcher" || user.role === "admin";

  const work: NavItem[] = [
    { href: "/cabinet", label: kk ? "Шолу" : "Обзор", icon: <IconHome />, match: (p) => p === "/cabinet" },
  ];
  if (canTexts) {
    work.push({
      href: "/cabinet/texts",
      label: kk ? "Мәтіндер" : "Тексты",
      icon: <IconText />,
      match: (p) => p.startsWith("/cabinet/texts"),
    });
  }
  if (canResearch) {
    work.push({
      href: "/cabinet/research",
      label: kk ? "Зерттеулер" : "Исследования",
      icon: <IconFlask />,
      match: (p) => p.startsWith("/cabinet/research"),
    });
  }

  const reference: NavItem[] = [];
  if (canResearch) {
    reference.push({
      href: "/cabinet/methodology",
      label: kk ? "Әдістеме" : "Методика",
      icon: <IconBook />,
      match: (p) => p.startsWith("/cabinet/methodology"),
    });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    startTransition(() => {
      router.push("/");
      router.refresh();
    });
  }

  function renderGroup(title: string, items: NavItem[]) {
    if (items.length === 0) return null;
    return (
      <div className="cab-nav-group">
        <span className="cab-nav-title">{title}</span>
        {items.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="cab-nav-link"
              aria-current={active ? "page" : undefined}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <aside className="cab-sidebar">
      <div className="cab-user">
        <span className="avatar avatar-lg" aria-hidden="true">
          {initialsOf(user.displayName)}
        </span>
        <div className="cab-user-text">
          <strong>{user.displayName}</strong>
          <span>{user.email}</span>
          <span className="badge badge-verified" style={{ alignSelf: "flex-start", marginTop: "4px" }}>
            {ROLE_LABELS[user.role][locale]}
          </span>
        </div>
      </div>

      <nav className="cab-nav" aria-label={kk ? "Кабинет бөлімдері" : "Разделы кабинета"}>
        {renderGroup(kk ? "Жұмыс" : "Работа", work)}
        {renderGroup(kk ? "Анықтама" : "Справка", reference)}
      </nav>

      <div className="cab-sidebar-foot">
        <Link href="/" className="cab-nav-link">
          <IconGlobe />
          <span>{kk ? "Сайтқа өту" : "Перейти на сайт"}</span>
        </Link>
        <button type="button" className="cab-nav-link" onClick={handleLogout} disabled={pending}>
          <IconLogout />
          <span>{kk ? "Шығу" : "Выйти"}</span>
        </button>
      </div>
    </aside>
  );
}
