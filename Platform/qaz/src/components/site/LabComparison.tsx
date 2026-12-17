"use client";

import { useState } from "react";
import Link from "next/link";
import type { LabDiffNotesMap, VariantCode } from "@/db/schema";
import type { PublicTextSummary } from "@/lib/queries";
import { computeWordDiff } from "@/lib/research";
import {
  CONTEXT_LABELS,
  GENRE_LABELS,
  VARIANT_LABELS,
  type Locale,
} from "@/lib/i18n";

interface LabScenarioItem {
  id: string;
  slug: string;
  titleKk: string;
  titleRu: string;
  contextNoteKk: string;
  contextNoteRu: string;
  genre: "artistic" | "publicistic" | "educational";
  variant00Kk: string;
  variant10Kk: string;
  variant01Kk: string;
  variant11Kk: string;
  diffNotesJson: LabDiffNotesMap;
}

interface LabComparisonProps {
  locale: Locale;
  scenarios: LabScenarioItem[];
  libraryTrio: PublicTextSummary[];
}

export function LabComparison({ locale, scenarios, libraryTrio }: LabComparisonProps) {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [hasMetaphor, setHasMetaphor] = useState(true);
  const [hasRepetition, setHasRepetition] = useState(false);
  const [mobileTab, setMobileTab] = useState<"compare" | "base">("compare");

  const scenario = scenarios[scenarioIndex];
  if (!scenario) {
    return (
      <div className="editorial-sheet" style={{ padding: "32px" }}>
        <p>{locale === "kk" ? "Оқу сценарийлері әзірге жоқ." : "Учебные сценарии пока не добавлены."}</p>
      </div>
    );
  }

  const activeCode: VariantCode = `${hasMetaphor ? "1" : "0"}${hasRepetition ? "1" : "0"}` as VariantCode;
  const variantTextMap: Record<VariantCode, string> = {
    "00": scenario.variant00Kk,
    "10": scenario.variant10Kk,
    "01": scenario.variant01Kk,
    "11": scenario.variant11Kk,
  };

  const baseText = scenario.variant00Kk;
  const activeText = variantTextMap[activeCode];
  const diffTokens = computeWordDiff(baseText, activeText);
  const activeNote = scenario.diffNotesJson[activeCode];

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <span className="eyebrow">
          {locale === "kk" ? "Оқу зертханасы · Салыстыру режимі" : "Учебная лаборатория · Режим сравнения"}
        </span>
        <h1 style={{ fontSize: "clamp(1.875rem, 3vw, 2.5rem)" }}>
          {locale === "kk" ? "Стилистикалық нұсқаларды салыстыру" : "Сравнение стилистических редакций"}
        </h1>
        <p style={{ color: "var(--ink-muted)", maxWidth: "68ch" }}>
          {locale === "kk"
            ? "Метафора мен қайталау тәсілдерін қосып-өшіріп, мәтіннің реңкі мен ырғағы қалай өзгеретінін бақылаңыз. Бұл оқу режимі зерттеу дерекқорына жазылмайды."
            : "Включайте и отключайте метафору и повтор, чтобы увидеть изменения в тексте. Учебное сравнение полностью отделено от сбора исследовательских данных."}
        </p>
      </div>

      <section className="editorial-sheet stack-md" style={{ padding: "24px" }}>
        <div className="row-wrap" style={{ justifyContent: "space-between", gap: "16px" }}>
          <div className="stack-xs">
            <span className="eyebrow">{locale === "kk" ? "Таңдалған мәтін" : "Выбранный текст"}</span>
            <div className="row-wrap">
              {scenarios.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  className={`btn btn-sm ${idx === scenarioIndex ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setScenarioIndex(idx)}
                >
                  {locale === "kk" ? sc.titleKk : sc.titleRu}
                </button>
              ))}
            </div>
          </div>

          <div className="stack-xs">
            <span className="eyebrow">{locale === "kk" ? "Тәсілдерді қосу" : "Переключатели приёмов"}</span>
            <div className="row-wrap">
              <button
                type="button"
                role="switch"
                aria-checked={hasMetaphor}
                className="toggle"
                onClick={() => setHasMetaphor((v) => !v)}
              >
                <span className="toggle-track" aria-hidden="true">
                  <span className="toggle-thumb" />
                </span>
                <span className="toggle-label">
                  {locale === "kk" ? "Метафора" : "Метафора"}
                  <small>
                    {hasMetaphor
                      ? locale === "kk" ? "қосулы" : "включена"
                      : locale === "kk" ? "өшірулі" : "выключена"}
                  </small>
                </span>
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={hasRepetition}
                className="toggle"
                onClick={() => setHasRepetition((v) => !v)}
              >
                <span className="toggle-track" aria-hidden="true">
                  <span className="toggle-thumb" />
                </span>
                <span className="toggle-label">
                  {locale === "kk" ? "Қайталау" : "Повтор"}
                  <small>
                    {hasRepetition
                      ? locale === "kk" ? "қосулы" : "включён"
                      : locale === "kk" ? "өшірулі" : "выключен"}
                  </small>
                </span>
              </button>
            </div>
          </div>
        </div>

        <p style={{ fontSize: "0.9375rem", color: "var(--ink-muted)" }}>
          {locale === "kk" ? scenario.contextNoteKk : scenario.contextNoteRu}
        </p>
      </section>

      <div className="lab-mobile-tabs row-wrap">
        <button
          type="button"
          className={`btn btn-sm ${mobileTab === "compare" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setMobileTab("compare")}
        >
          {VARIANT_LABELS[activeCode][locale]}
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mobileTab === "base" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setMobileTab("base")}
        >
          {VARIANT_LABELS["00"][locale]}
        </button>
      </div>

      <section className="lab-compare-grid">
        <div
          className={`editorial-sheet stack-sm lab-col-base ${mobileTab === "base" ? "is-active" : ""}`}
          style={{ padding: "28px" }}
        >
          <div className="row-wrap" style={{ justifyContent: "space-between" }}>
            <span className="badge">{VARIANT_LABELS["00"][locale]}</span>
            <span style={{ fontSize: "0.875rem", color: "var(--ink-muted)" }}>
              {baseText.length} {locale === "kk" ? "таңба" : "симв."}
            </span>
          </div>
          <p lang="kk" className="reader-prose" style={{ fontSize: "1.1875rem" }}>
            {baseText}
          </p>
        </div>

        <div
          className={`editorial-sheet stack-sm lab-col-selected ${mobileTab === "compare" ? "is-active" : ""}`}
          style={{ padding: "28px", borderColor: "var(--accent-primary)" }}
        >
          <div className="row-wrap" style={{ justifyContent: "space-between" }}>
            <span className="badge device-badge-metaphor">{VARIANT_LABELS[activeCode][locale]}</span>
            <span style={{ fontSize: "0.875rem", color: "var(--ink-muted)" }}>
              {activeText.length} {locale === "kk" ? "таңба" : "симв."}
            </span>
          </div>
          <p lang="kk" className="reader-prose" style={{ fontSize: "1.1875rem" }}>
            {activeCode === "00"
              ? activeText
              : diffTokens.map((tok, i) => {
                  if (tok.type === "removed") return null;
                  if (tok.type === "added") {
                    return (
                      <span key={i} className="diff-added">
                        {tok.text}
                      </span>
                    );
                  }
                  return <span key={i}>{tok.text}</span>;
                })}
          </p>
        </div>
      </section>

      <section className="editorial-sheet stack-sm" style={{ padding: "24px 28px" }}>
        <span className="eyebrow">
          {locale === "kk" ? "Өзгерістің стилистикалық түсіндірмесі" : "Пояснение стилистических изменений"}
        </span>
        <h2 style={{ fontSize: "1.375rem" }}>{VARIANT_LABELS[activeCode][locale]}</h2>
        <p style={{ fontSize: "1rem" }}>
          {locale === "kk" ? activeNote.summaryKk : activeNote.summaryRu}
        </p>
        <ul style={{ margin: 0, paddingLeft: "20px", color: "var(--ink-muted)" }} className="stack-xs">
          {(locale === "kk" ? activeNote.changesKk : activeNote.changesRu).map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </section>

      <hr className="section-rule" />

      <section className="stack-md">
        <div className="stack-xs">
          <span className="eyebrow">
            {locale === "kk" ? "Пәнаралық бағыт" : "Междисциплинарный маршрут"}
          </span>
          <h2 style={{ fontSize: "1.625rem" }}>
            {locale === "kk"
              ? "Кітапхана ашылуы: Әдебиет → Журналистика → Педагогика"
              : "Открытие библиотеки: Литература → Журналистика → Педагогика"}
          </h2>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "20px",
          }}
        >
          {libraryTrio.map((item) => (
            <article key={item.id} className="editorial-sheet stack-xs" style={{ padding: "22px" }}>
              <div className="row-wrap">
                <span className="badge">{CONTEXT_LABELS[item.genre][locale]}</span>
                <span className="badge">{GENRE_LABELS[item.genre][locale]}</span>
              </div>
              <h3 lang="kk" style={{ fontSize: "1.1875rem", marginTop: "4px" }}>
                {item.titleKk}
              </h3>
              <p style={{ fontSize: "0.9375rem", color: "var(--ink-muted)" }}>
                {locale === "kk" ? item.summaryKk : item.summaryRu}
              </p>
              <Link href={`/texts/${item.slug}`} style={{ fontWeight: 600, fontSize: "0.9375rem" }}>
                {locale === "kk" ? "Ридерде ашу →" : "Открыть в ридере →"}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <style jsx>{`
        .lab-mobile-tabs {
          display: none;
        }
        .lab-compare-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 24px;
        }
        @media (max-width: 820px) {
          .lab-mobile-tabs {
            display: flex;
          }
          .lab-compare-grid {
            grid-template-columns: 1fr;
          }
          .lab-col-base:not(.is-active),
          .lab-col-selected:not(.is-active) {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
