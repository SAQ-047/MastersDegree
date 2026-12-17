"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { PublicTextDetail } from "@/lib/queries";
import type { DeviceType } from "@/db/schema";
import {
  DEVICE_LABELS,
  GENRE_LABELS,
  REVIEW_STATUS_LABELS,
  UI_TEXT,
  type Locale,
  t,
} from "@/lib/i18n";
import { splitBodyIntoParagraphs, segmentParagraph } from "@/lib/annotations";

interface TextReaderProps {
  locale: Locale;
  text: PublicTextDetail;
  backHref: string;
}

const ALL_DEVICES: DeviceType[] = ["metaphor", "epithet", "repetition", "rhetorical_question"];

export function TextReader({ locale, text, backHref }: TextReaderProps) {
  const [selectedId, setSelectedId] = useState<string | null>(text.annotations[0]?.id ?? null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [ruOverride, setRuOverride] = useState<boolean | null>(null);
  const showRuExplanation = ruOverride ?? locale === "ru";
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const savedScrollY = useRef<number>(0);

  const paragraphs = splitBodyIntoParagraphs(text.bodyKk);
  const selected = text.annotations.find((a) => a.id === selectedId) ?? null;

  function handleSelectAnnotation(annId: string, buttonEl: HTMLButtonElement | null) {
    setSelectedId(annId);
    lastTriggerRef.current = buttonEl;
    savedScrollY.current = window.scrollY;
    if (window.innerWidth <= 860) {
      setMobileSheetOpen(true);
    }
  }

  function handleCloseMobileSheet() {
    setMobileSheetOpen(false);
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollY.current, behavior: "instant" as ScrollBehavior });
      lastTriggerRef.current?.focus();
    });
  }

  const commentaryContent = selected ? (
    <div className="stack-sm">
      <div className="row-wrap" style={{ justifyContent: "space-between" }}>
        <span className={`badge device-badge-${selected.deviceType}`}>
          {DEVICE_LABELS[selected.deviceType][locale]}
        </span>
        {selected.isDisputed && (
          <span className="badge badge-demo">{t(UI_TEXT.common.disputedBadge, locale)}</span>
        )}
      </div>

      <blockquote
        lang="kk"
        style={{
          margin: 0,
          padding: "12px 14px",
          backgroundColor: "var(--bg-paper)",
          borderLeft: "3px solid var(--accent-primary)",
          fontFamily: "var(--font-serif)",
          fontSize: "1.0625rem",
        }}
      >
        «{selected.quote}»
      </blockquote>

      <div className="stack-xs">
        <span className="eyebrow">
          {locale === "kk" ? "Контекстегі қызметі" : "Функция в контексте"}
        </span>
        <p lang="kk" style={{ fontSize: "0.9375rem", lineHeight: 1.6 }}>
          {selected.explanationKk}
        </p>
      </div>

      {selected.explanationRu && (
        <div className="stack-xs">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ alignSelf: "flex-start", paddingLeft: 0 }}
            onClick={() => setRuOverride(!showRuExplanation)}
          >
            {showRuExplanation
              ? locale === "kk"
                ? "Орысша түсіндірмені жасыру"
                : "Скрыть пояснение на русском"
              : t(UI_TEXT.common.ruNoteToggle, locale)}
          </button>
          {showRuExplanation && (
            <p lang="ru" style={{ fontSize: "0.9375rem", color: "var(--ink-muted)", lineHeight: 1.6 }}>
              {selected.explanationRu}
            </p>
          )}
        </div>
      )}

      {selected.isDisputed && (selected.disputeNoteKk || selected.disputeNoteRu) && (
        <div className="alert alert-warning" style={{ fontSize: "0.875rem" }}>
          <strong>{locale === "kk" ? "Нақтылау ескертпесі: " : "Примечание для уточнения: "}</strong>
          {locale === "kk" ? selected.disputeNoteKk : selected.disputeNoteRu}
        </div>
      )}

      <hr className="section-rule" />

      <div className="stack-xs">
        <span className="eyebrow">
          {locale === "kk" ? "Осы мәтіндегі барлық белгілеулер" : "Все аннотации в тексте"}
        </span>
        <div className="stack-xs" style={{ gap: "6px" }}>
          {text.annotations.map((ann) => (
            <button
              key={ann.id}
              type="button"
              className={`btn btn-sm ${selected.id === ann.id ? "btn-primary" : "btn-secondary"}`}
              style={{ justifyContent: "flex-start", textAlign: "left" }}
              onClick={() => setSelectedId(ann.id)}
            >
              <span lang="kk" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                {ann.quote}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  ) : (
    <p style={{ color: "var(--ink-muted)" }}>
      {locale === "kk"
        ? "Түсіндірмені көру үшін мәтіндегі бөлектелген фрагментті басыңыз."
        : "Нажмите на выделенный фрагмент в тексте, чтобы открыть пояснение."}
    </p>
  );

  return (
    <div className="stack-md">
      <div className="row-wrap" style={{ justifyContent: "space-between" }}>
        <Link href={backHref} style={{ fontWeight: 600 }}>
          {t(UI_TEXT.common.backToCollection, locale)}
        </Link>
        <div className="row-wrap">
          <Link href="/lab" className="btn btn-secondary btn-sm">
            {locale === "kk" ? "Зертханада салыстыру" : "Сравнить в лаборатории"}
          </Link>
          {text.exerciseCount > 0 && (
            <Link href="/exercises" className="btn btn-primary btn-sm">
              {locale === "kk" ? "Тапсырманы орындау" : "Выполнить упражнение"}
            </Link>
          )}
        </div>
      </div>

      <div className="reader-layout">
        <aside
          className="reader-outline-col stack-md"
          style={{ position: "sticky", top: "88px" }}
          aria-label={locale === "kk" ? "Мәтін навигациясы" : "Навигация по тексту"}
        >
          <div className="stack-xs">
            <span className="eyebrow">{locale === "kk" ? "Абзацтар" : "Абзацы"}</span>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }} className="stack-xs">
              {paragraphs.map((p) => (
                <li key={p.index}>
                  <a
                    href={`#para-${p.index}`}
                    style={{ fontSize: "0.875rem", color: "var(--ink-muted)", textDecoration: "none" }}
                  >
                    {locale === "kk" ? `${p.index}-абзац` : `Абзац ${p.index}`}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <hr className="section-rule" />

          <div className="stack-xs">
            <span className="eyebrow">{locale === "kk" ? "Белгілеу аңызы" : "Легенда разметки"}</span>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }} className="stack-xs">
              {ALL_DEVICES.map((d) => (
                <li key={d}>
                  <span className={`ann-span ann-span-${d}`} style={{ fontSize: "0.875rem", cursor: "default" }}>
                    {DEVICE_LABELS[d][locale]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <article className="editorial-sheet" style={{ padding: "32px clamp(20px, 4vw, 44px)" }}>
          <header className="stack-sm" style={{ marginBottom: "28px" }}>
            <div className="row-wrap">
              <span className="badge">{GENRE_LABELS[text.genre][locale]}</span>
              {text.isLearningExample && (
                <span className="badge">{t(UI_TEXT.common.learningExample, locale)}</span>
              )}
              <span
                className={`badge ${text.reviewStatus === "verified" ? "badge-verified" : ""}`}
              >
                {REVIEW_STATUS_LABELS[text.reviewStatus][locale]}
              </span>
              <span className="badge">v{text.versionNumber}</span>
            </div>

            <h1 lang="kk" style={{ fontSize: "clamp(1.75rem, 3vw, 2.375rem)", lineHeight: 1.2 }}>
              {text.titleKk}
            </h1>

            {locale === "ru" && text.titleRu && (
              <p style={{ fontSize: "1.0625rem", color: "var(--ink-muted)" }}>{text.titleRu}</p>
            )}

            <p style={{ fontSize: "0.9375rem", color: "var(--ink-muted)" }}>
              {locale === "kk" ? text.summaryKk : text.summaryRu}
            </p>
          </header>

          <hr className="section-rule" style={{ marginBottom: "28px" }} />

          <div lang="kk" className="reader-prose">
            {paragraphs.map((p) => {
              const segments = segmentParagraph(p, text.annotations);
              return (
                <div key={p.index} id={`para-${p.index}`} className="reader-paragraph">
                  <span className="paragraph-num" aria-hidden="true">
                    {p.index}
                  </span>
                  <p>
                    {segments.map((seg, idx) =>
                      seg.annotation ? (
                        <button
                          key={`${p.index}-${idx}`}
                          type="button"
                          className={`ann-span ann-span-${seg.annotation.deviceType}`}
                          aria-pressed={selectedId === seg.annotation.id}
                          aria-label={`${seg.text} — ${DEVICE_LABELS[seg.annotation.deviceType][locale]}`}
                          onClick={(e) => handleSelectAnnotation(seg.annotation!.id, e.currentTarget)}
                        >
                          {seg.text}
                        </button>
                      ) : (
                        <span key={`${p.index}-${idx}`}>{seg.text}</span>
                      )
                    )}
                  </p>
                </div>
              );
            })}
          </div>

          <hr className="section-rule" style={{ marginTop: "32px", marginBottom: "18px" }} />

          <footer style={{ fontSize: "0.875rem", color: "var(--ink-muted)" }} className="stack-xs">
            <p>
              <strong>{t(UI_TEXT.common.sourceLabel, locale)}:</strong> {text.sourceTitle}
              {text.sourceAuthor ? ` · ${text.sourceAuthor}` : ""}
            </p>
            {text.sourceBasis && <p>{text.sourceBasis}</p>}
          </footer>
        </article>

        <aside
          className="editorial-sheet desktop-commentary"
          style={{ padding: "22px", position: "sticky", top: "88px" }}
          aria-label={locale === "kk" ? "Стилистикалық түсіндірме" : "Стилистический комментарий"}
        >
          {commentaryContent}
        </aside>
      </div>

      {mobileSheetOpen && selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={locale === "kk" ? "Стилистикалық түсіндірме" : "Стилистический комментарий"}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 60,
            backgroundColor: "rgba(25, 36, 31, 0.45)",
            display: "flex",
            alignItems: "flex-end",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseMobileSheet();
          }}
        >
          <div
            className="editorial-sheet"
            style={{
              width: "100%",
              maxHeight: "80vh",
              overflowY: "auto",
              padding: "20px",
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
            }}
          >
            <div className="row-wrap" style={{ justifyContent: "space-between", marginBottom: "12px" }}>
              <strong>{locale === "kk" ? "Талдау панелі" : "Панель разбора"}</strong>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCloseMobileSheet}>
                {locale === "kk" ? "Жабу" : "Закрыть"}
              </button>
            </div>
            {commentaryContent}
          </div>
        </div>
      )}

      <style jsx>{`
        @media (max-width: 860px) {
          .desktop-commentary {
            position: static !important;
          }
        }
      `}</style>
    </div>
  );
}
