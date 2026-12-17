"use client";

import { useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { DEVICE_LABELS, UI_TEXT, t } from "@/lib/i18n";
import {
  splitBodyIntoParagraphs,
  segmentParagraph,
  type AnnotationItem,
} from "@/lib/annotations";

interface HomeInteractiveFragmentProps {
  locale: Locale;
  slug: string;
  titleKk: string;
  bodyKk: string;
  annotations: AnnotationItem[];
}

export function HomeInteractiveFragment({
  locale,
  slug,
  titleKk,
  bodyKk,
  annotations,
}: HomeInteractiveFragmentProps) {
  const [selectedId, setSelectedId] = useState<string>(annotations[0]?.id ?? "");
  const paragraphs = splitBodyIntoParagraphs(bodyKk).slice(0, 2);
  const selected = annotations.find((a) => a.id === selectedId) ?? annotations[0];

  return (
    <section
      className="editorial-sheet demo-card"
      aria-label={t(UI_TEXT.home.sampleLabel, locale)}
    >
      <div className="demo-card-bar">
        <span className="demo-card-title">{t(UI_TEXT.home.sampleLabel, locale)}</span>
        <span className="badge">{t(UI_TEXT.common.learningExample, locale)}</span>
      </div>
      <div className="demo-card-body">

      <h2
        lang="kk"
        style={{
          fontSize: "1.375rem",
          marginBottom: "16px",
          fontFamily: "var(--font-serif), 'Noto Serif', Georgia, serif",
        }}
      >
        {titleKk}
      </h2>

      <div lang="kk" className="reader-prose" style={{ fontSize: "1.125rem", lineHeight: 1.7 }}>
        {paragraphs.map((p) => {
          const segments = segmentParagraph(p, annotations);
          return (
            <div key={p.index} className="reader-paragraph" style={{ marginBottom: "1em" }}>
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
                      aria-pressed={selected?.id === seg.annotation.id}
                      onClick={() => setSelectedId(seg.annotation!.id)}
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

      {selected && (
        <div
          role="region"
          aria-live="polite"
          style={{
            marginTop: "20px",
            padding: "16px 18px",
            backgroundColor: "var(--bg-paper)",
            border: "1px solid var(--border-hairline)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <div className="row-wrap" style={{ marginBottom: "8px", justifyContent: "space-between" }}>
            <span className={`badge device-badge-${selected.deviceType}`}>
              {DEVICE_LABELS[selected.deviceType][locale]}
            </span>
            <Link href={`/texts/${slug}`} style={{ fontSize: "0.875rem", fontWeight: 600 }}>
              {locale === "kk" ? "Толық мәтінді ашу →" : "Открыть весь текст →"}
            </Link>
          </div>
          <p
            lang="kk"
            style={{
              fontFamily: "var(--font-serif)",
              fontWeight: 600,
              marginBottom: "6px",
            }}
          >
            «{selected.quote}»
          </p>
          <p style={{ fontSize: "0.9375rem", color: "var(--ink-primary)" }}>
            {locale === "kk" ? selected.explanationKk : selected.explanationRu}
          </p>
        </div>
      )}
      </div>
    </section>
  );
}
