"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { ROLE_LABELS, type Locale } from "@/lib/i18n";
import { IconChevron, IconHome, IconLogout } from "@/components/ui/Icons";

export function initialsOf(name: string): string {
  const clean = name.replace(/\([^)]*\)/g, " ");
  const words = clean.match(/\p{L}[\p{L}\p{M}'’-]*/gu) ?? [];
  const [firstWord, secondWord] = words;
  if (!firstWord) return "?";
  if (secondWord) {
    return (Array.from(firstWord)[0] + Array.from(secondWord)[0]).toUpperCase();
  }
  const [first = "?", second = ""] = Array.from(firstWord);
  return first.toUpperCase() + second.toLowerCase();
}

export function UserMenu({
  locale,
  user,
  disabled,
  onLogout,
}: {
  locale: Locale;
  user: SessionUser;
  disabled: boolean;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const kk = locale === "kk";

  useEffect(() => {
    if (!open) return;
    function onPointer(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="user-menu" ref={rootRef}>
      <button
        type="button"
        className="user-menu-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="avatar" aria-hidden="true">
          {initialsOf(user.displayName)}
        </span>
        <span className="user-menu-name">
          <strong>{user.displayName}</strong>
          <small>{ROLE_LABELS[user.role][locale]}</small>
        </span>
        <IconChevron />
        <span className="sr-only">{kk ? "Пайдаланушы мәзірі" : "Меню пользователя"}</span>
      </button>

      {open && (
        <div className="user-menu-panel" role="menu">
          <div className="user-menu-head">
            <span className="avatar avatar-lg" aria-hidden="true">
              {initialsOf(user.displayName)}
            </span>
            <div className="stack-xs" style={{ gap: "2px", minWidth: 0 }}>
              <strong>{user.displayName}</strong>
              <span className="user-menu-email">{user.email}</span>
              <span className="badge badge-verified" style={{ alignSelf: "flex-start" }}>
                {ROLE_LABELS[user.role][locale]}
              </span>
            </div>
          </div>
          <Link href="/cabinet" role="menuitem" className="user-menu-item" onClick={() => setOpen(false)}>
            <IconHome />
            {kk ? "Жұмыс кабинеті" : "Рабочий кабинет"}
          </Link>
          <button
            type="button"
            role="menuitem"
            className="user-menu-item"
            disabled={disabled}
            onClick={onLogout}
          >
            <IconLogout />
            {kk ? "Шығу" : "Выйти"}
          </button>
        </div>
      )}
    </div>
  );
}
