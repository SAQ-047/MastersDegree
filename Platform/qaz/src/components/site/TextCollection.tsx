"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DeviceType, Genre } from "@/db/schema";
import type { PublicTextSummary } from "@/lib/queries";
import {
  DEVICE_LABELS,
  GENRE_LABELS,
  REVIEW_STATUS_LABELS,
  UI_TEXT,
  type Locale,
  t,
} from "@/lib/i18n";

interface TextCollectionProps {
  locale: Locale;
  items: PublicTextSummary[];
  initialQuery: string;
  initialGenre: string;
  initialDevice: string;
  initialTheme: string;
}

const GENRES: Genre[] = ["artistic", "publicistic", "educational"];
const DEVICES: DeviceType[] = ["metaphor", "epithet", "repetition", "rhetorical_question"];

export function TextCollection({
  locale,
  items,
  initialQuery,
  initialGenre,
  initialDevice,
  initialTheme,
}: TextCollectionProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [genre, setGenre] = useState(initialGenre);
  const [device, setDevice] = useState(initialDevice);
  const [theme, setTheme] = useState(initialTheme);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    (genre ? 1 : 0) + (device ? 1 : 0) + (theme ? 1 : 0) + (query.trim() ? 1 : 0);

  function buildSearchParams(next: {
    q?: string;
    genre?: string;
    device?: string;
    theme?: string;
  }): string {
    const sp = new URLSearchParams();
    const nq = next.q !== undefined ? next.q : query;
    const ng = next.genre !== undefined ? next.genre : genre;
    const nd = next.device !== undefined ? next.device : device;
    const nt = next.theme !== undefined ? next.theme : theme;
    if (nq.trim()) sp.set("q", nq.trim());
    if (ng) sp.set("genre", ng);
    if (nd) sp.set("device", nd);
    if (nt) sp.set("theme", nt);
    const qs = sp.toString();
    return qs ? `?${qs}` : "";
  }

  function applyFilters(next: { q?: string; genre?: string; device?: string; theme?: string }) {
    if (next.q !== undefined) setQuery(next.q);
    if (next.genre !== undefined) setGenre(next.genre);
    if (next.device !== undefined) setDevice(next.device);
    if (next.theme !== undefined) setTheme(next.theme);
    const qs = buildSearchParams(next);
    router.push(`/texts${qs}`);
  }

  function resetAll() {
    setQuery("");
    setGenre("");
    setDevice("");
    setTheme("");
    router.push("/texts");
  }

  const currentQs = buildSearchParams({});

  const filterForm = (
    <div className="editorial-sheet stack-md" style={{ padding: "20px" }}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyFilters({ q: query });
        }}
        className="stack-xs"
      >
        <label htmlFor="collection-search" className="field-label">
          {locale === "kk" ? "Мәтін бойынша іздеу" : "Поиск по текстам"}
        </label>
        <div className="search-row">
          <input
            id="collection-search"
            type="search"
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={locale === "kk" ? "Мысалы: кітапхана, өңір, ғасыр..." : "Например: кітапхана, өңір..."}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            {locale === "kk" ? "Іздеу" : "Найти"}
          </button>
        </div>
      </form>

      <div className="stack-xs">
        <span className="field-label">{locale === "kk" ? "Жанр / контекст" : "Жанр / контекст"}</span>
        <div className="stack-xs" style={{ gap: "6px" }}>
          <button
            type="button"
            className={`btn btn-sm ${genre === "" ? "btn-primary" : "btn-secondary"}`}
            style={{ justifyContent: "flex-start" }}
            onClick={() => applyFilters({ genre: "" })}
          >
            {locale === "kk" ? "Барлық жанрлар" : "Все жанры"}
          </button>
          {GENRES.map((g) => (
            <button
              key={g}
              type="button"
              className={`btn btn-sm ${genre === g ? "btn-primary" : "btn-secondary"}`}
              style={{ justifyContent: "flex-start" }}
              onClick={() => applyFilters({ genre: genre === g ? "" : g })}
            >
              {GENRE_LABELS[g][locale]}
            </button>
          ))}
        </div>
      </div>

      <div className="stack-xs">
        <span className="field-label">{locale === "kk" ? "Стилистикалық тәсіл" : "Стилистический приём"}</span>
        <div className="stack-xs" style={{ gap: "6px" }}>
          <button
            type="button"
            className={`btn btn-sm ${device === "" ? "btn-primary" : "btn-secondary"}`}
            style={{ justifyContent: "flex-start" }}
            onClick={() => applyFilters({ device: "" })}
          >
            {locale === "kk" ? "Барлық тәсілдер" : "Все приёмы"}
          </button>
          {DEVICES.map((d) => (
            <button
              key={d}
              type="button"
              className={`btn btn-sm ${device === d ? "btn-primary" : "btn-secondary"}`}
              style={{ justifyContent: "flex-start" }}
              onClick={() => applyFilters({ device: device === d ? "" : d })}
            >
              {DEVICE_LABELS[d][locale]}
            </button>
          ))}
        </div>
      </div>

      <div className="stack-xs">
        <span className="field-label">
          {locale === "kk" ? "Пәнаралық сюжет" : "Междисциплинарный сюжет"}
        </span>
        <button
          type="button"
          className={`btn btn-sm ${theme === "library_opening" ? "btn-primary" : "btn-secondary"}`}
          style={{ justifyContent: "flex-start" }}
          onClick={() =>
            applyFilters({ theme: theme === "library_opening" ? "" : "library_opening" })
          }
        >
          {locale === "kk" ? "Кітапхананың ашылуы (3 контекст)" : "Открытие библиотеки (3 контекста)"}
        </button>
      </div>

      {activeFilterCount > 0 && (
        <button type="button" onClick={resetAll} className="btn btn-ghost btn-sm">
          {t(UI_TEXT.common.resetFilters, locale)}
        </button>
      )}
    </div>
  );

  return (
    <div className="stack-md">
      <div className="row-wrap" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <div className="stack-xs">
          <span className="eyebrow">
            {locale === "kk" ? "Оқу жинағы" : "Учебная коллекция"}
          </span>
          <h1 style={{ fontSize: "clamp(1.875rem, 3vw, 2.5rem)" }}>
            {locale === "kk" ? "Қазақ тілі мәтіндері" : "Тексты на казахском языке"}
          </h1>
          <p style={{ color: "var(--ink-muted)" }}>
            {locale === "kk"
              ? `Табылды: ${items.length} мәтін. Барлық түпнұсқа мәтіндер қазақ тілінде берілген.`
              : `Найдено текстов: ${items.length}. Все исходные тексты сохраняются на казахском языке.`}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary mobile-filter-trigger"
          aria-expanded={mobileFiltersOpen}
          onClick={() => setMobileFiltersOpen((v) => !v)}
        >
          {locale === "kk" ? "Сүзгілер" : "Фильтры"}
          {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
        </button>
      </div>

      <style jsx>{`
        .mobile-filter-trigger {
          display: none;
        }
        @media (max-width: 900px) {
          .mobile-filter-trigger {
            display: inline-flex;
          }
          .desktop-filters {
            display: ${mobileFiltersOpen ? "block" : "none"};
          }
        }
      `}</style>

      <div className="collection-layout">
        <aside className="desktop-filters" aria-label={locale === "kk" ? "Мәтін сүзгілері" : "Фильтры текстов"}>
          {filterForm}
        </aside>

        <section aria-label={locale === "kk" ? "Мәтіндер тізімі" : "Список текстов"}>
          {items.length === 0 ? (
            <div className="editorial-sheet stack-sm" style={{ padding: "32px" }}>
              <h2 style={{ fontSize: "1.375rem" }}>
                {locale === "kk"
                  ? "Берілген сүзгілер бойынша мәтін табылмады"
                  : "По заданным фильтрам тексты не найдены"}
              </h2>
              <p style={{ color: "var(--ink-muted)" }}>
                {locale === "kk"
                  ? "Іздеу сөзін өзгертіп көріңіз немесе жанр мен тәсіл сүзгілерін тазалаңыз."
                  : "Попробуйте изменить поисковый запрос или сбросьте выбранные фильтры жанра и приёма."}
              </p>
              <div>
                <button type="button" onClick={resetAll} className="btn btn-primary">
                  {t(UI_TEXT.common.resetFilters, locale)}
                </button>
              </div>
            </div>
          ) : (
            <div className="editorial-sheet" style={{ overflow: "hidden" }}>
              {items.map((item, idx) => {
                const readerHref = currentQs
                  ? `/texts/${item.slug}?from=${encodeURIComponent(currentQs)}`
                  : `/texts/${item.slug}`;
                return (
                  <article
                    key={item.id}
                    style={{
                      padding: "22px 24px",
                      borderTop: idx === 0 ? "none" : "1px solid var(--border-hairline)",
                    }}
                  >
                    <div className="stack-xs">
                      <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                        <div className="row-wrap" style={{ gap: "6px" }}>
                          <span className="badge">{GENRE_LABELS[item.genre][locale]}</span>
                          {item.isLearningExample && (
                            <span className="badge">{t(UI_TEXT.common.learningExample, locale)}</span>
                          )}
                          <span
                            className={`badge ${
                              item.reviewStatus === "verified" ? "badge-verified" : ""
                            }`}
                          >
                            {REVIEW_STATUS_LABELS[item.reviewStatus][locale]}
                          </span>
                        </div>
                        <span style={{ fontSize: "0.875rem", color: "var(--ink-muted)" }}>
                          {locale === "kk"
                            ? `${item.annotationCount} белгілеу`
                            : `${item.annotationCount} аннот.`}
                        </span>
                      </div>

                      <h2 style={{ fontSize: "1.375rem", marginTop: "4px" }}>
                        <Link
                          href={readerHref}
                          lang="kk"
                          style={{ color: "var(--ink-primary)", textDecoration: "none" }}
                        >
                          {item.titleKk}
                        </Link>
                      </h2>

                      {locale === "ru" && item.titleRu && (
                        <p style={{ fontSize: "0.9375rem", color: "var(--ink-muted)" }}>
                          {item.titleRu}
                        </p>
                      )}

                      <p
                        lang="kk"
                        style={{
                          fontFamily: "var(--font-serif)",
                          fontSize: "1.0625rem",
                          color: "var(--ink-primary)",
                          lineHeight: 1.6,
                        }}
                      >
                        {item.excerptKk}
                      </p>

                      <div
                        className="row-wrap"
                        style={{ justifyContent: "space-between", paddingTop: "6px" }}
                      >
                        <div className="row-wrap" style={{ gap: "6px" }}>
                          {item.devices.map((d) => (
                            <span key={d} className={`badge device-badge-${d}`}>
                              {DEVICE_LABELS[d][locale]}
                            </span>
                          ))}
                        </div>
                        <Link href={readerHref} style={{ fontWeight: 600, fontSize: "0.9375rem" }}>
                          {t(UI_TEXT.common.readMore, locale)}
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
