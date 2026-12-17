"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import type { DeviceType, Genre, PublishStatus, ReviewStatus } from "@/db/schema";
import {
  checkAnnotationsAgainstBody,
  normalizeTextForOffsets,
  splitBodyIntoParagraphs,
  segmentParagraph,
  type AnnotationItem,
} from "@/lib/annotations";
import { DEVICE_LABELS, GENRE_LABELS, REVIEW_STATUS_LABELS, type Locale } from "@/lib/i18n";
import { slugify } from "@/lib/slug";
import { NETWORK_ERROR, apiErrorMessage } from "@/lib/api-errors";

interface InitialTextData {
  id: string;
  slug: string;
  genre: Genre;
  isLearningExample: boolean;
  sourceTitle: string;
  sourceAuthor: string;
  sourceBasis: string;
  status: PublishStatus;
  reviewStatus: ReviewStatus;
  titleKk: string;
  titleRu: string;
  summaryKk: string;
  summaryRu: string;
  bodyKk: string;
  annotations: AnnotationItem[];
}

export function TextEditor({
  locale,
  mode,
  initial,
}: {
  locale: Locale;
  mode: "create" | "edit";
  initial?: InitialTextData;
}) {
  const router = useRouter();
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);

  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(false);
  const [genre, setGenre] = useState<Genre>(initial?.genre ?? "artistic");
  const [isLearningExample, setIsLearningExample] = useState(initial?.isLearningExample ?? true);
  const [sourceTitle, setSourceTitle] = useState(
    initial?.sourceTitle ?? "Оқу үлгісі · QazStyle Lab"
  );
  const [sourceAuthor, setSourceAuthor] = useState(initial?.sourceAuthor ?? "");
  const [sourceBasis, setSourceBasis] = useState(initial?.sourceBasis ?? "");
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>(initial?.reviewStatus ?? "draft");
  const [titleKk, setTitleKk] = useState(initial?.titleKk ?? "");
  const [titleRu, setTitleRu] = useState(initial?.titleRu ?? "");
  const [summaryKk, setSummaryKk] = useState(initial?.summaryKk ?? "");
  const [summaryRu, setSummaryRu] = useState(initial?.summaryRu ?? "");
  const [bodyKk, setBodyKk] = useState(initial?.bodyKk ?? "");
  const [annList, setAnnList] = useState<AnnotationItem[]>(initial?.annotations ?? []);

  const [draftStart, setDraftStart] = useState<number>(0);
  const [draftEnd, setDraftEnd] = useState<number>(0);
  const [draftQuote, setDraftQuote] = useState("");
  const [draftDevice, setDraftDevice] = useState<DeviceType>("metaphor");
  const [draftExpKk, setDraftExpKk] = useState("");
  const [draftExpRu, setDraftExpRu] = useState("");
  const [previewMode, setPreviewMode] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (errorMsg) alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [errorMsg]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const normalizedBody = normalizeTextForOffsets(bodyKk);
  const rangeChecks = checkAnnotationsAgainstBody(normalizedBody, annList);
  const hasInvalidRanges = rangeChecks.some((c) => c.status !== "valid");

  function captureSelectionFromBody() {
    const el = bodyRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (end <= start) {
      setErrorMsg(
        locale === "kk"
          ? "Алдымен мәтін өрісінен фрагментті белгілеп алыңыз."
          : "Сначала выделите фрагмент в поле казахского текста."
      );
      return;
    }
    setErrorMsg(null);
    setDraftStart(start);
    setDraftEnd(end);
    setDraftQuote(normalizedBody.slice(start, end));
  }

  function addAnnotation() {
    if (!draftQuote || draftEnd <= draftStart || normalizedBody.slice(draftStart, draftEnd) !== draftQuote) {
      setErrorMsg(
        locale === "kk"
          ? "Фрагмент ауқымы мәтінге сәйкес келмейді. Қайта таңдаңыз."
          : "Диапазон фрагмента не совпадает с текстом. Выделите фрагмент заново."
      );
      return;
    }
    if (draftExpKk.trim().length < 3 || draftExpRu.trim().length < 3) {
      setErrorMsg(
        locale === "kk"
          ? "Қазақша және орысша түсіндірмені толтырыңыз."
          : "Заполните пояснение на казахском и русском языках."
      );
      return;
    }
    setErrorMsg(null);
    setAnnList((prev) => [
      ...prev,
      {
        id: `local-${Date.now()}`,
        startOffset: draftStart,
        endOffset: draftEnd,
        quote: draftQuote,
        deviceType: draftDevice,
        explanationKk: draftExpKk.trim(),
        explanationRu: draftExpRu.trim(),
        isDisputed: false,
        disputeNoteKk: null,
        disputeNoteRu: null,
      },
    ]);
    setDraftQuote("");
    setDraftExpKk("");
    setDraftExpRu("");
  }

  function relocateAnnotation(id: string, startOffset: number, endOffset: number) {
    setAnnList((prev) =>
      prev.map((a) => (a.id === id ? { ...a, startOffset, endOffset } : a))
    );
  }

  function removeAnnotation(id: string) {
    setAnnList((prev) => prev.filter((a) => a.id !== id));
  }

  async function saveWithStatus(targetStatus: PublishStatus) {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (hasInvalidRanges) {
      setErrorMsg(
        locale === "kk"
          ? "Сақтау алдында сәйкессіз белгілеулерді түзетіңіз немесе жойыңыз."
          : "Перед сохранением исправьте или удалите устаревшие аннотации."
      );
      return;
    }

    if (targetStatus === "published" && annList.length === 0) {
      setErrorMsg(
        locale === "kk"
          ? "Жариялау үшін кемінде бір валидті белгілеу қажет."
          : "Для публикации нужна хотя бы одна валидная аннотация."
      );
      return;
    }

    const kk = locale === "kk";
    const problem =
      mode === "create" && !/^[a-z0-9-]+$/.test(slug.trim())
        ? kk
          ? "Бет мекенжайын латын әріптерімен жазыңыз (мысалы: auyl-kitaphanasy)."
          : "Укажите адрес страницы латиницей (например: auyl-kitaphanasy)."
        : titleKk.trim().length < 2
        ? kk ? "Қазақша тақырыпты енгізіңіз." : "Введите заголовок на казахском."
        : summaryKk.trim().length < 5 || summaryRu.trim().length < 5
        ? kk ? "Қысқаша сипаттаманы екі тілде де жазыңыз (кемінде 5 таңба)." : "Заполните краткое описание на обоих языках (не короче 5 символов)."
        : normalizedBody.trim().length < 20
        ? kk ? "Мәтін тым қысқа: кемінде 20 таңба жазыңыз." : "Текст слишком короткий: нужно не менее 20 символов."
        : sourceTitle.trim().length < 2
        ? kk ? "Дереккөзді көрсетіңіз." : "Укажите источник."
        : null;
    if (problem) {
      setErrorMsg(problem);
      return;
    }

    setSaving(true);
    const payload = {
      ...(mode === "create" ? { slug: slug.trim() } : {}),
      genre,
      isLearningExample,
      sourceTitle: sourceTitle.trim(),
      sourceAuthor: sourceAuthor.trim() || null,
      sourceBasis: sourceBasis.trim() || null,
      status: targetStatus,
      reviewStatus,
      titleKk: titleKk.trim(),
      titleRu: titleRu.trim() || null,
      summaryKk: summaryKk.trim(),
      summaryRu: summaryRu.trim(),
      bodyKk: normalizedBody,
      annotations: annList.map((a) => ({
        startOffset: a.startOffset,
        endOffset: a.endOffset,
        quote: a.quote,
        deviceType: a.deviceType,
        explanationKk: a.explanationKk,
        explanationRu: a.explanationRu,
        isDisputed: a.isDisputed,
        disputeNoteKk: a.disputeNoteKk,
        disputeNoteRu: a.disputeNoteRu,
      })),
    };

    const url = mode === "create" ? "/api/cabinet/texts" : `/api/cabinet/texts/${initial!.id}`;
    let res: Response;
    let data: { ok?: boolean; id?: string; slug?: string; error?: string };
    try {
      res = await fetch(url, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      data = (await res.json()) as typeof data;
    } catch {
      setSaving(false);
      setErrorMsg(NETWORK_ERROR[locale]);
      return;
    }
    setSaving(false);

    if (!res.ok) {
      setErrorMsg(apiErrorMessage(data.error, res.status, locale));
      return;
    }

    setSuccessMsg(
      targetStatus === "published"
        ? locale === "kk"
          ? "Мәтін жарияланды!"
          : "Материал опубликован!"
        : locale === "kk"
        ? "Жоба сақталды."
        : "Черновик сохранён."
    );

    if (mode === "create" && data.id) {
      router.push(`/cabinet/texts/${data.id}`);
    } else {
      router.refresh();
    }
  }

  const paragraphs = splitBodyIntoParagraphs(normalizedBody);

  return (
    <div className="stack-md">
      <PageHeader
        sticky
        crumbsLabel={locale === "kk" ? "Навигация жолы" : "Навигационная цепочка"}
        crumbs={[
          { label: "Кабинет", href: "/cabinet" },
          { label: locale === "kk" ? "Мәтіндер" : "Тексты", href: "/cabinet/texts" },
          {
            label:
              mode === "create"
                ? locale === "kk" ? "Жаңа мәтін" : "Новый текст"
                : titleKk || (locale === "kk" ? "Мәтінді өңдеу" : "Редактирование"),
          },
        ]}
        title={
          mode === "create"
            ? locale === "kk" ? "Жаңа оқу мәтіні" : "Новый учебный текст"
            : locale === "kk" ? "Мәтінді өңдеу" : "Редактирование текста"
        }
        badges={
          mode === "edit" && initial ? (
            <>
              <span className={`badge ${initial.status === "published" ? "badge-verified" : ""}`}>
                {initial.status === "published"
                  ? locale === "kk" ? "Сайтта жарияланған" : "Опубликован на сайте"
                  : locale === "kk" ? "Жоба, сайтта көрінбейді" : "Черновик, на сайте не виден"}
              </span>
              {initial.status === "published" && (
                <Link href={`/texts/${initial.slug}`} target="_blank" style={{ fontSize: "0.875rem" }}>
                  {locale === "kk" ? "Сайтта көру →" : "Открыть на сайте →"}
                </Link>
              )}
            </>
          ) : undefined
        }
        actions={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPreviewMode((v) => !v)}>
              {previewMode
                ? locale === "kk" ? "Редакторға оралу" : "К редактору"
                : locale === "kk" ? "Алдын ала қарау" : "Предпросмотр"}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" disabled={saving} onClick={() => saveWithStatus("draft")}>
              {initial?.status === "published"
                ? locale === "kk" ? "Жариялаудан алу" : "Снять с публикации"
                : locale === "kk" ? "Жобаны сақтау" : "Сохранить черновик"}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={saving || hasInvalidRanges}
              onClick={() => saveWithStatus("published")}
            >
              {initial?.status === "published"
                ? locale === "kk" ? "Өзгерістерді сақтау" : "Сохранить изменения"
                : locale === "kk" ? "Сайтта жариялау" : "Опубликовать на сайте"}
            </button>
          </>
        }
      />

      {errorMsg && (
        <div role="alert" className="alert alert-error" ref={alertRef}>
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div role="status" className="alert alert-success">
          {successMsg}
        </div>
      )}

      {previewMode ? (
        <section className="editorial-sheet stack-md" style={{ padding: "28px" }}>
          <h2 lang="kk">{titleKk || "—"}</h2>
          <div lang="kk" className="reader-prose">
            {paragraphs.map((p) => {
              const segs = segmentParagraph(p, annList);
              return (
                <div key={p.index} className="reader-paragraph">
                  <span className="paragraph-num">{p.index}</span>
                  <p>
                    {segs.map((s, i) =>
                      s.annotation ? (
                        <span key={i} className={`ann-span ann-span-${s.annotation.deviceType}`}>
                          {s.text}
                        </span>
                      ) : (
                        <span key={i}>{s.text}</span>
                      )
                    )}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="stack-md">
          <section className="form-section">
            <div className="form-section-head">
              <h2>
                <span className="step-badge">1</span>
                {locale === "kk" ? "Негізгі мәлімет" : "Основное"}
              </h2>
              <p>
                {locale === "kk"
                  ? "Тақырып пен қысқаша сипаттама сайттағы мәтіндер тізімінде көрсетіледі."
                  : "Заголовок и краткое описание показываются в списке текстов на сайте."}
              </p>
            </div>
            <div className="field-pair">
              <div className="field-group">
                <label className="field-label" htmlFor="ed-title-kk">
                  {locale === "kk" ? "Тақырып (қазақша)" : "Заголовок (на казахском)"}
                </label>
                <input
                  id="ed-title-kk"
                  className="input"
                  lang="kk"
                  value={titleKk}
                  onChange={(e) => {
                    setTitleKk(e.target.value);
                    if (mode === "create" && !slugTouched) setSlug(slugify(e.target.value));
                  }}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="ed-title-ru">
                  {locale === "kk" ? "Орысша атауы (міндетті емес)" : "Заголовок на русском (необязательно)"}
                </label>
                <input id="ed-title-ru" className="input" value={titleRu} onChange={(e) => setTitleRu(e.target.value)} />
              </div>
            </div>
            <div className="field-pair">
              <div className="field-group">
                <label className="field-label" htmlFor="ed-sum-kk">
                  {locale === "kk" ? "Қысқаша сипаттама (қазақша)" : "Краткое описание (на казахском)"}
                </label>
                <input id="ed-sum-kk" className="input" lang="kk" value={summaryKk} onChange={(e) => setSummaryKk(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="ed-sum-ru">
                  {locale === "kk" ? "Қысқаша сипаттама (орысша)" : "Краткое описание (на русском)"}
                </label>
                <input id="ed-sum-ru" className="input" value={summaryRu} onChange={(e) => setSummaryRu(e.target.value)} />
              </div>
            </div>
            <div className="field-pair">
              <div className="field-group">
                <label className="field-label" htmlFor="ed-genre">
                  {locale === "kk" ? "Жанр" : "Жанр"}
                </label>
                <select id="ed-genre" className="select" value={genre} onChange={(e) => setGenre(e.target.value as Genre)}>
                  {(["artistic", "publicistic", "educational"] as Genre[]).map((g) => (
                    <option key={g} value={g}>
                      {GENRE_LABELS[g][locale]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="ed-review">
                  {locale === "kk" ? "Тексеру мәртебесі" : "Статус проверки"}
                </label>
                <select
                  id="ed-review"
                  className="select"
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value as ReviewStatus)}
                >
                  {(["draft", "in_review", "verified"] as ReviewStatus[]).map((rs) => (
                    <option key={rs} value={rs}>
                      {REVIEW_STATUS_LABELS[rs][locale]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {mode === "create" && (
              <div className="field-group">
                <label className="field-label" htmlFor="ed-slug">
                  {locale === "kk" ? "Бет мекенжайы" : "Адрес страницы"}
                </label>
                <input
                  id="ed-slug"
                  className="input"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="zhanalyq-matin"
                />
                <span className="field-hint">
                  {locale === "kk"
                    ? `Тақырыптан автоматты құрылады: /texts/${slug || "…"}. Тек латын әріптері, сандар мен сызықша.`
                    : `Создаётся из заголовка автоматически: /texts/${slug || "…"}. Только латиница, цифры и дефис.`}
                </span>
              </div>
            )}
          </section>

          <section className="form-section">
            <div className="form-section-head">
              <h2>
                <span className="step-badge">2</span>
                {locale === "kk" ? "Мәтін" : "Текст"}
              </h2>
              <p>
                {locale === "kk"
                  ? "Абзацтарды бос жолмен бөліңіз. Мәтінді өзгертсеңіз, белгілеулерді қайта тексеріңіз."
                  : "Разделяйте абзацы пустой строкой. После правки текста проверьте разметку."}
              </p>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="ed-body">
                {locale === "kk" ? "Қазақша мәтін" : "Текст на казахском"}
              </label>
              <textarea
                id="ed-body"
                ref={bodyRef}
                className="textarea"
                lang="kk"
                style={{ minHeight: "240px", fontFamily: "var(--font-serif)", fontSize: "1.0625rem" }}
                value={bodyKk}
                onChange={(e) => setBodyKk(e.target.value)}
              />
              <span className="field-hint">
                {normalizedBody.length} {locale === "kk" ? "таңба" : "символов"}
              </span>
            </div>
          </section>

          <details className="form-section">
            <summary style={{ cursor: "pointer", fontWeight: 600 }}>
              {locale === "kk" ? "Дереккөз және жариялау негізі" : "Источник и основание публикации"}
            </summary>
            <div className="stack-md" style={{ paddingTop: "18px" }}>
              <div className="field-pair">
                <div className="field-group">
                  <label className="field-label" htmlFor="ed-source">
                    {locale === "kk" ? "Дереккөз" : "Источник"}
                  </label>
                  <input id="ed-source" className="input" value={sourceTitle} onChange={(e) => setSourceTitle(e.target.value)} />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="ed-author">
                    {locale === "kk" ? "Автор" : "Автор"}
                  </label>
                  <input id="ed-author" className="input" value={sourceAuthor} onChange={(e) => setSourceAuthor(e.target.value)} />
                </div>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="ed-basis">
                  {locale === "kk" ? "Жариялау негізі" : "Основание публикации"}
                </label>
                <input id="ed-basis" className="input" value={sourceBasis} onChange={(e) => setSourceBasis(e.target.value)} />
              </div>
              <label className="row-wrap" style={{ cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={isLearningExample}
                  onChange={(e) => setIsLearningExample(e.target.checked)}
                />
                <span>{locale === "kk" ? "«Оқу үлгісі» белгісі" : "Пометить как «Учебный пример»"}</span>
              </label>
            </div>
          </details>

          <section className="form-section">
            <div className="row-wrap" style={{ justifyContent: "space-between" }}>
              <h2 style={{ fontSize: "1.125rem", margin: 0 }}>
                <span className="step-badge">3</span>
                {locale === "kk" ? "Фрагменттерді белгілеу" : "Разметка фрагментов"} ({annList.length})
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={captureSelectionFromBody}
              >
                {locale === "kk"
                  ? "Мәтіннен таңдалған фрагментті алу"
                  : "Взять выделенный фрагмент из текста"}
              </button>
            </div>

            <ol className="stack-xs" style={{ margin: 0, paddingLeft: "20px", color: "var(--ink-muted)" }}>
              <li>
                {locale === "kk"
                  ? "Жоғарыдағы мәтін өрісінде керекті сөзді немесе сөйлемді тышқанмен белгілеңіз."
                  : "В поле текста выше выделите мышью нужное слово или фразу."}
              </li>
              <li>
                {locale === "kk"
                  ? "«Мәтіннен таңдалған фрагментті алу» түймесін басыңыз."
                  : "Нажмите «Взять выделенный фрагмент из текста»."}
              </li>
              <li>
                {locale === "kk"
                  ? "Тәсілді таңдап, түсіндірмені екі тілде жазыңыз да, «Белгілеу қосу» түймесін басыңыз."
                  : "Выберите приём, напишите пояснение на двух языках и нажмите «Добавить аннотацию». Для публикации нужна хотя бы одна."}
              </li>
            </ol>

            {hasInvalidRanges && (
              <div role="alert" className="alert alert-warning">
                {locale === "kk"
                  ? "Мәтін өзгергендіктен кейбір белгілеулерді қайта тексеру қажет. Жариялау алдында түзетіңіз."
                  : "После правки текста часть аннотаций потеряла точный диапазон. Обновите или удалите их перед публикацией."}
              </div>
            )}

            <div
              className="stack-sm"
              style={{
                padding: "16px",
                backgroundColor: "var(--bg-paper)",
                border: "1px solid var(--border-hairline)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div className="row-wrap">
                <span className="eyebrow">{locale === "kk" ? "Таңдалған фрагмент" : "Выбранный фрагмент"}</span>
                <strong lang="kk">
                  {draftQuote
                    ? `«${draftQuote}»`
                    : locale === "kk"
                    ? "әлі таңдалмаған"
                    : "пока не выбран"}
                </strong>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="ann-device">
                  {locale === "kk" ? "Тәсіл" : "Приём"}
                </label>
                <select
                  id="ann-device"
                  className="select"
                  value={draftDevice}
                  onChange={(e) => setDraftDevice(e.target.value as DeviceType)}
                >
                  {(["metaphor", "epithet", "repetition", "rhetorical_question"] as DeviceType[]).map(
                    (d) => (
                      <option key={d} value={d}>
                        {DEVICE_LABELS[d][locale]}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div className="field-pair">
              <div className="field-group">
                <label className="field-label" htmlFor="ann-exp-kk">
                  {locale === "kk" ? "Түсіндірме (қазақша)" : "Пояснение (на казахском)"}
                </label>
                <input
                  id="ann-exp-kk"
                  className="input"
                  value={draftExpKk}
                  onChange={(e) => setDraftExpKk(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="ann-exp-ru">
                  {locale === "kk" ? "Түсіндірме (орысша)" : "Пояснение (на русском)"}
                </label>
                <input
                  id="ann-exp-ru"
                  className="input"
                  value={draftExpRu}
                  onChange={(e) => setDraftExpRu(e.target.value)}
                />
              </div>
              </div>
              <div>
                <button type="button" className="btn btn-primary btn-sm" onClick={addAnnotation}>
                  {locale === "kk" ? "+ Белгілеу қосу" : "+ Добавить аннотацию"}
                </button>
              </div>
            </div>

            <div className="stack-xs">
              {annList.map((ann) => {
                const check = rangeChecks.find((c) => c.id === ann.id);
                return (
                  <div
                    key={ann.id}
                    style={{
                      padding: "14px 16px",
                      border: "1px solid var(--border-hairline)",
                      borderRadius: "var(--radius-sm)",
                      backgroundColor:
                        check?.status === "valid" ? "var(--bg-surface)" : "var(--status-warning-bg)",
                    }}
                    className="stack-xs"
                  >
                    <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                      <div className="row-wrap">
                        <span className={`badge device-badge-${ann.deviceType}`}>
                          {DEVICE_LABELS[ann.deviceType][locale]}
                        </span>
                        <strong lang="kk">«{ann.quote}»</strong>
                      </div>
                      <div className="row-wrap">
                        {check?.status === "relocatable" &&
                          check.suggestedStartOffset !== undefined &&
                          check.suggestedEndOffset !== undefined && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                relocateAnnotation(
                                  ann.id,
                                  check.suggestedStartOffset!,
                                  check.suggestedEndOffset!
                                )
                              }
                            >
                              {locale === "kk" ? "Ауқымды жаңарту" : "Обновить диапазон"}
                            </button>
                          )}
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => removeAnnotation(ann.id)}
                        >
                          {locale === "kk" ? "Жою" : "Удалить"}
                        </button>
                      </div>
                    </div>
                    <p style={{ fontSize: "0.875rem", color: "var(--ink-muted)" }}>
                      {locale === "kk" ? ann.explanationKk : ann.explanationRu}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
