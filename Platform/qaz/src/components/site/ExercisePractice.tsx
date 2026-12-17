"use client";

import { useState } from "react";
import Link from "next/link";
import type { ExerciseOption, ExerciseType, Genre } from "@/db/schema";
import {
  splitBodyIntoParagraphs,
  segmentParagraph,
  type AnnotationItem,
} from "@/lib/annotations";
import { CONTEXT_LABELS, GENRE_LABELS, type Locale } from "@/lib/i18n";

interface ExerciseItem {
  id: string;
  genre: Genre;
  exerciseType: ExerciseType;
  promptKk: string;
  promptRu: string;
  targetAnnotationId: string | null;
  optionsJson: ExerciseOption[] | null;
  modelAnswerKk: string | null;
  modelAnswerRu: string | null;
  explanationKk: string;
  explanationRu: string;
  textSlug: string;
  textTitleKk: string;
  textTitleRu: string | null;
  textBodyKk: string;
  annotations: AnnotationItem[];
}

export function ExercisePractice({
  locale,
  items,
}: {
  locale: Locale;
  items: ExerciseItem[];
}) {
  const [genreFilter, setGenreFilter] = useState<Genre | "all">("all");
  const [index, setIndex] = useState(0);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [openText, setOpenText] = useState("");
  const [checked, setChecked] = useState(false);

  const filtered =
    genreFilter === "all" ? items : items.filter((item) => item.genre === genreFilter);
  const current = filtered[index] ?? filtered[0];

  function resetAttempt() {
    setSelectedAnnotationId(null);
    setSelectedOptionId(null);
    setOpenText("");
    setChecked(false);
  }

  function goTo(nextIdx: number) {
    setIndex(nextIdx);
    resetAttempt();
  }

  if (!current) {
    return (
      <div className="editorial-sheet" style={{ padding: "32px" }}>
        <p>{locale === "kk" ? "Тапсырмалар табылмады." : "Упражнения не найдены."}</p>
      </div>
    );
  }

  const paragraphs = splitBodyIntoParagraphs(current.textBodyKk);
  const selectedOption = current.optionsJson?.find((o) => o.id === selectedOptionId) ?? null;

  const isCorrect =
    current.exerciseType === "find_fragment"
      ? selectedAnnotationId === current.targetAnnotationId
      : current.exerciseType === "open_response"
      ? null
      : Boolean(selectedOption?.isCorrect);

  const canCheck =
    current.exerciseType === "find_fragment"
      ? Boolean(selectedAnnotationId)
      : current.exerciseType === "open_response"
      ? openText.trim().length > 0
      : Boolean(selectedOptionId);

  return (
    <div className="container-narrow" style={{ paddingInline: 0 }}>
      <div className="stack-md">
        <div className="stack-xs">
          <span className="eyebrow">
            {locale === "kk" ? "Оқу тапсырмалары" : "Учебные упражнения"}
          </span>
          <h1 style={{ fontSize: "clamp(1.875rem, 3vw, 2.5rem)" }}>
            {locale === "kk" ? "Тәжірибелік талдау" : "Практика разбора"}
          </h1>
        </div>

        <div className="row-wrap" style={{ justifyContent: "space-between" }}>
          <div className="row-wrap" style={{ gap: "6px" }}>
            <button
              type="button"
              className={`btn btn-sm ${genreFilter === "all" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => {
                setGenreFilter("all");
                goTo(0);
              }}
            >
              {locale === "kk" ? "Барлығы" : "Все"} ({items.length})
            </button>
            {(["artistic", "publicistic", "educational"] as Genre[]).map((g) => (
              <button
                key={g}
                type="button"
                className={`btn btn-sm ${genreFilter === g ? "btn-primary" : "btn-secondary"}`}
                onClick={() => {
                  setGenreFilter(g);
                  goTo(0);
                }}
              >
                {CONTEXT_LABELS[g][locale]}
              </button>
            ))}
          </div>

          <span style={{ fontSize: "0.9375rem", color: "var(--ink-muted)", fontWeight: 600 }}>
            {index + 1} / {filtered.length}
          </span>
        </div>

        <section className="editorial-sheet stack-md" style={{ padding: "28px clamp(18px, 4vw, 34px)" }}>
          <div className="row-wrap" style={{ justifyContent: "space-between" }}>
            <div className="row-wrap" style={{ gap: "6px" }}>
              <span className="badge">{CONTEXT_LABELS[current.genre][locale]}</span>
              <span className="badge">{GENRE_LABELS[current.genre][locale]}</span>
            </div>
            <Link href={`/texts/${current.textSlug}`} style={{ fontSize: "0.875rem", fontWeight: 600 }}>
              {locale === "kk" ? "Мәтінді ридерде ашу →" : "Открыть текст в ридере →"}
            </Link>
          </div>

          <h2 style={{ fontSize: "1.375rem", lineHeight: 1.35 }}>
            {locale === "kk" ? current.promptKk : current.promptRu}
          </h2>

          <div
            style={{
              padding: "20px 22px",
              backgroundColor: "var(--bg-paper)",
              border: "1px solid var(--border-hairline)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <p
              lang="kk"
              style={{
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "var(--ink-muted)",
                marginBottom: "10px",
              }}
            >
              {current.textTitleKk}
            </p>

            <div lang="kk" className="reader-prose" style={{ fontSize: "1.125rem", lineHeight: 1.68 }}>
              {paragraphs.map((p) => {
                const segments = segmentParagraph(p, current.annotations);
                return (
                  <p key={p.index} style={{ marginBottom: "0.9em" }}>
                    {segments.map((seg, i) => {
                      if (!seg.annotation) {
                        return <span key={i}>{seg.text}</span>;
                      }
                      if (current.exerciseType === "find_fragment") {
                        const isPicked = selectedAnnotationId === seg.annotation.id;
                        return (
                          <button
                            key={i}
                            type="button"
                            className="ann-span"
                            aria-pressed={isPicked}
                            disabled={checked}
                            onClick={() => setSelectedAnnotationId(seg.annotation!.id)}
                            style={{
                              backgroundColor: isPicked ? "var(--accent-soft)" : "var(--bg-surface)",
                              borderBottom: isPicked
                                ? "2px solid var(--accent-primary)"
                                : "1px dashed var(--border-strong)",
                            }}
                          >
                            {seg.text}
                          </button>
                        );
                      }
                      const isTarget = seg.annotation.id === current.targetAnnotationId;
                      return (
                        <span
                          key={i}
                          className={
                            isTarget
                              ? `ann-span ann-span-${seg.annotation.deviceType}`
                              : undefined
                          }
                          style={isTarget ? { cursor: "default" } : undefined}
                        >
                          {seg.text}
                        </span>
                      );
                    })}
                  </p>
                );
              })}
            </div>
          </div>

          {current.exerciseType === "find_fragment" && (
            <p className="field-hint">
              {selectedAnnotationId
                ? locale === "kk"
                  ? "Фрагмент таңдалды. Жауабыңызды тексеріңіз."
                  : "Фрагмент выбран. Нажмите «Проверить ответ»."
                : locale === "kk"
                ? "Жоғарыдағы мәтіннен тиісті үзіндіні басыңыз."
                : "Нажмите на нужный фрагмент прямо в тексте выше."}
            </p>
          )}

          {current.optionsJson && current.optionsJson.length > 0 && (
            <fieldset style={{ border: "none", padding: 0, margin: 0 }} className="stack-xs">
              <legend className="field-label" style={{ marginBottom: "8px" }}>
                {locale === "kk" ? "Нұсқаны таңдаңыз:" : "Выберите вариант ответа:"}
              </legend>
              {current.optionsJson.map((opt) => {
                const isPicked = selectedOptionId === opt.id;
                return (
                  <label
                    key={opt.id}
                    style={{
                      display: "flex",
                      gap: "12px",
                      alignItems: "flex-start",
                      padding: "14px 16px",
                      borderRadius: "var(--radius-md)",
                      border: `1px solid ${
                        isPicked ? "var(--accent-primary)" : "var(--border-hairline)"
                      }`,
                      backgroundColor: isPicked ? "var(--accent-soft)" : "var(--bg-surface)",
                      cursor: checked ? "default" : "pointer",
                    }}
                  >
                    <input
                      type="radio"
                      name={`ex-${current.id}`}
                      value={opt.id}
                      checked={isPicked}
                      disabled={checked}
                      onChange={() => setSelectedOptionId(opt.id)}
                      style={{ marginTop: "4px" }}
                    />
                    <span>{locale === "kk" ? opt.labelKk : opt.labelRu}</span>
                  </label>
                );
              })}
            </fieldset>
          )}

          {current.exerciseType === "open_response" && (
            <div className="field-group">
              <label htmlFor="open-answer-box" className="field-label">
                {locale === "kk" ? "Сіздің нұсқаңыз және қысқаша түсіндірмеңіз" : "Ваш вариант и краткое пояснение"}
              </label>
              <textarea
                id="open-answer-box"
                className="textarea"
                value={openText}
                onChange={(e) => setOpenText(e.target.value)}
                placeholder={
                  locale === "kk"
                    ? "Өз редакцияңызды осында жазыңыз..."
                    : "Напишите свой вариант на казахском и краткое пояснение..."
                }
              />
              <span className="field-hint">
                {locale === "kk"
                  ? "Еркін жауап автоматты баллмен бағаланбайды — әдістемелік үлгімен салыстырылады."
                  : "Свободному ответу не выставляется автоматический балл — он сопоставляется с методическим образцом."}
              </span>
            </div>
          )}

          <div className="row-wrap" style={{ justifyContent: "space-between" }}>
            <div className="row-wrap">
              {!checked ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canCheck}
                  onClick={() => setChecked(true)}
                >
                  {current.exerciseType === "open_response"
                    ? locale === "kk"
                      ? "Үлгімен салыстыру"
                      : "Сравнить с образцом"
                    : locale === "kk"
                    ? "Тексеру"
                    : "Проверить"}
                </button>
              ) : (
                <button type="button" className="btn btn-secondary" onClick={resetAttempt}>
                  {locale === "kk" ? "Қайта орындау" : "Попробовать снова"}
                </button>
              )}
            </div>

            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={index <= 0}
                onClick={() => goTo(index - 1)}
              >
                {locale === "kk" ? "← Алдыңғы" : "← Предыдущее"}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={index >= filtered.length - 1}
                onClick={() => goTo(index + 1)}
              >
                {locale === "kk" ? "Келесі →" : "Следующее →"}
              </button>
            </div>
          </div>

          {checked && (
            <div
              role="status"
              className={`alert ${
                isCorrect === true
                  ? "alert-success"
                  : isCorrect === false
                  ? "alert-error"
                  : "alert-warning"
              } stack-xs`}
            >
              {isCorrect === true && (
                <strong>{locale === "kk" ? "Дұрыс жауап!" : "Верный ответ!"}</strong>
              )}
              {isCorrect === false && (
                <strong>
                  {locale === "kk"
                    ? "Бұл жолы дәл келмеді. Түсіндірмені қараңыз:"
                    : "Ответ не совпал. Посмотрите разбор:"}
                </strong>
              )}
              {selectedOption && (
                <p>{locale === "kk" ? selectedOption.feedbackKk : selectedOption.feedbackRu}</p>
              )}
              {current.exerciseType === "open_response" && (
                <p>
                  {locale === "kk" ? current.modelAnswerKk : current.modelAnswerRu}
                </p>
              )}
              <p>{locale === "kk" ? current.explanationKk : current.explanationRu}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
