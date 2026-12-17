"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import type { Genre } from "@/db/schema";
import { GENRE_LABELS, type Locale } from "@/lib/i18n";
import { NETWORK_ERROR, apiErrorMessage } from "@/lib/api-errors";
import { slugify } from "@/lib/slug";

type Pair = { kk: string; ru: string };

const VARIANT_FIELDS: Array<{ code: "00" | "10" | "01" | "11"; title: Pair; hint: Pair }> = [
  {
    code: "00",
    title: { kk: "1-нұсқа · Бастапқы", ru: "Версия 1 · Исходная" },
    hint: {
      kk: "Қосымша тәсілсіз, бейтарап мәтін (код 00).",
      ru: "Нейтральный текст без дополнительных приёмов (код 00).",
    },
  },
  {
    code: "10",
    title: { kk: "2-нұсқа · Метафорамен", ru: "Версия 2 · С метафорой" },
    hint: {
      kk: "Сол мағына, бірақ метафора қосылған (код 10).",
      ru: "Тот же смысл, но с добавленной метафорой (код 10).",
    },
  },
  {
    code: "01",
    title: { kk: "3-нұсқа · Қайталаумен", ru: "Версия 3 · С повтором" },
    hint: {
      kk: "Сол мағына, бірақ қайталау қосылған (код 01).",
      ru: "Тот же смысл, но с добавленным повтором (код 01).",
    },
  },
  {
    code: "11",
    title: { kk: "4-нұсқа · Метафора мен қайталау", ru: "Версия 4 · Метафора и повтор" },
    hint: {
      kk: "Екі тәсіл бірге (код 11).",
      ru: "Оба приёма вместе (код 11).",
    },
  },
];

function Field({
  id,
  label,
  value,
  onChange,
  multiline = false,
  lang,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  lang?: string;
}) {
  return (
    <div className="field-group">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {multiline ? (
        <textarea id={id} className="textarea" lang={lang} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} className="input" lang={lang} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

export function NewExperimentForm({ locale }: { locale: Locale }) {
  const router = useRouter();
  const kk = locale === "kk";
  const pick = (p: Pair) => p[locale];

  const [titleKk, setTitleKk] = useState("");
  const [titleRu, setTitleRu] = useState("");
  const [hypothesisKk, setHypothesisKk] = useState("");
  const [hypothesisRu, setHypothesisRu] = useState("");
  const [genre, setGenre] = useState<Genre>("publicistic");
  const [audienceKk, setAudienceKk] = useState("ЖОО студенттері");
  const [audienceRu, setAudienceRu] = useState("Студенты вузов");
  const [questionKk, setQuestionKk] = useState(
    "Төмендегі қазақша үзіндіні оқып, оның мәнерлілігі мен түсініктілігін 1-ден 5-ке дейін бағалаңыз."
  );
  const [questionRu, setQuestionRu] = useState(
    "Прочитайте казахский фрагмент ниже и оцените его выразительность и понятность от 1 до 5."
  );
  const [criteriaKk, setCriteriaKk] = useState("Мәнерлілік (1–5) және Түсініктілік (1–5)");
  const [criteriaRu, setCriteriaRu] = useState("Выразительность (1–5) и Понятность (1–5)");
  const [instructionKk, setInstructionKk] = useState(
    "Мәтінді мұқият оқып, екі шкала бойынша өз әсеріңізді белгілеңіз. Жеке деректер жиналмайды."
  );
  const [instructionRu, setInstructionRu] = useState(
    "Внимательно прочитайте текст на казахском языке и поставьте оценки по двум шкалам. Персональные данные не собираются."
  );
  const [variants, setVariants] = useState({ "00": "", "10": "", "01": "", "11": "" });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (error) alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedVariants = {
      "00": variants["00"].trim(),
      "10": variants["10"].trim(),
      "01": variants["01"].trim(),
      "11": variants["11"].trim(),
    };
    if (titleKk.trim().length < 3 || titleRu.trim().length < 3) {
      setError(kk ? "Атауды қазақша және орысша жазыңыз." : "Укажите название на казахском и русском.");
      return;
    }
    if (hypothesisKk.trim().length < 5 || hypothesisRu.trim().length < 5) {
      setError(kk ? "Гипотезаны екі тілде жазыңыз." : "Опишите гипотезу на обоих языках.");
      return;
    }
    if (Object.values(trimmedVariants).some((v) => v.length < 10)) {
      setError(
        kk
          ? "Барлық төрт мәтін нұсқасын толтырыңыз (әрқайсысы кемінде 10 таңба)."
          : "Заполните все четыре версии текста (не короче 10 символов каждая)."
      );
      return;
    }

    const slug = `${slugify(titleRu) || slugify(titleKk) || "study"}-${Date.now().toString(36)}`.slice(0, 90);

    setSaving(true);
    try {
      const res = await fetch("/api/research/experiments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          titleKk: titleKk.trim(),
          titleRu: titleRu.trim(),
          hypothesisKk: hypothesisKk.trim(),
          hypothesisRu: hypothesisRu.trim(),
          genre,
          audienceKk: audienceKk.trim(),
          audienceRu: audienceRu.trim(),
          questionKk: questionKk.trim(),
          questionRu: questionRu.trim(),
          criteriaKk: criteriaKk.trim(),
          criteriaRu: criteriaRu.trim(),
          instructionKk: instructionKk.trim(),
          instructionRu: instructionRu.trim(),
          variants: trimmedVariants,
        }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) {
        setError(apiErrorMessage(data.error, res.status, locale));
        setSaving(false);
        return;
      }
      router.push(`/cabinet/research/${data.id}`);
    } catch {
      setError(NETWORK_ERROR[locale]);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="stack-md" noValidate>
      <PageHeader
        crumbsLabel={kk ? "Навигация жолы" : "Навигационная цепочка"}
        crumbs={[
          { label: "Кабинет", href: "/cabinet" },
          { label: kk ? "Зерттеулер" : "Исследования", href: "/cabinet/research" },
          { label: kk ? "Жаңа зерттеу" : "Новое исследование" },
        ]}
        title={kk ? "Жаңа зерттеу" : "Новое исследование"}
        description={
          kk
            ? "Зерттеу жоба күйінде сақталады. Қатысушыларға сілтеме тек раундты жариялағаннан кейін пайда болады."
            : "Исследование сохранится как черновик. Ссылка для участников появится только после публикации раунда."
        }
      />

      {error && (
        <div role="alert" className="alert alert-error" ref={alertRef}>
          {error}
        </div>
      )}

      <section className="form-section">
        <div className="form-section-head">
          <h2>
            <span className="step-badge">1</span>
            {kk ? "Негізгі мәлімет" : "Основное"}
          </h2>
          <p>
            {kk
              ? "Атау мен гипотезаны екі тілде жазыңыз: қатысушы өзіне ыңғайлы тілде көреді."
              : "Название и гипотезу нужно написать на двух языках: участник увидит текст на удобном ему языке."}
          </p>
        </div>
        <div className="field-pair">
          <Field id="exp-t-kk" label={kk ? "Атауы (қазақша)" : "Название (на казахском)"} value={titleKk} onChange={setTitleKk} lang="kk" />
          <Field id="exp-t-ru" label={kk ? "Атауы (орысша)" : "Название (на русском)"} value={titleRu} onChange={setTitleRu} />
        </div>
        <div className="field-group" style={{ maxWidth: "320px" }}>
          <label className="field-label" htmlFor="exp-genre">
            {kk ? "Мәтін жанры" : "Жанр текста"}
          </label>
          <select id="exp-genre" className="select" value={genre} onChange={(e) => setGenre(e.target.value as Genre)}>
            {(["artistic", "publicistic", "educational"] as Genre[]).map((g) => (
              <option key={g} value={g}>
                {GENRE_LABELS[g][locale]}
              </option>
            ))}
          </select>
        </div>
        <div className="field-pair">
          <Field id="exp-h-kk" label={kk ? "Гипотеза (қазақша)" : "Гипотеза (на казахском)"} value={hypothesisKk} onChange={setHypothesisKk} multiline lang="kk" />
          <Field id="exp-h-ru" label={kk ? "Гипотеза (орысша)" : "Гипотеза (на русском)"} value={hypothesisRu} onChange={setHypothesisRu} multiline />
        </div>
        <span className="field-hint">
          {kk
            ? "Гипотеза — не тексеретініңіздің қысқаша тұжырымы. Мысалы: «Метафора мәтіннің мәнерлілігін арттырады»."
            : "Гипотеза — краткая формулировка того, что вы проверяете. Например: «Метафора повышает выразительность текста»."}
        </span>
      </section>

      <section className="form-section">
        <div className="form-section-head">
          <h2>
            <span className="step-badge">2</span>
            {kk ? "Мәтіннің төрт нұсқасы" : "Четыре версии текста"}
          </h2>
          <p>
            {kk
              ? "Төрт нұсқада да мағына мен фактілер бірдей болуы керек, тек стиль өзгереді. Әр қатысушы тек бір нұсқаны кездейсоқ көреді."
              : "Во всех версиях смысл и факты одинаковые, меняется только стиль. Каждый участник случайным образом увидит одну из версий."}
          </p>
        </div>
        <div className="field-pair">
          {VARIANT_FIELDS.map((v) => (
            <div key={v.code} className="field-group">
              <label className="field-label" htmlFor={`var-${v.code}`}>
                {pick(v.title)} ({variants[v.code].length} {kk ? "таңба" : "симв."})
              </label>
              <textarea
                id={`var-${v.code}`}
                className="textarea"
                lang="kk"
                value={variants[v.code]}
                onChange={(e) => setVariants({ ...variants, [v.code]: e.target.value })}
                aria-describedby={`var-${v.code}-hint`}
              />
              <span id={`var-${v.code}-hint`} className="field-hint">
                {pick(v.hint)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <details className="form-section">
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>
          <span className="step-badge">3</span>
          {kk ? "Қатысушы не көреді (әдепкі мәндер дайын)" : "Что увидит участник (значения по умолчанию готовы)"}
        </summary>
        <div className="stack-md" style={{ paddingTop: "18px" }}>
          <div className="field-pair">
            <Field id="exp-aud-kk" label={kk ? "Аудитория (қазақша)" : "Аудитория (на казахском)"} value={audienceKk} onChange={setAudienceKk} lang="kk" />
            <Field id="exp-aud-ru" label={kk ? "Аудитория (орысша)" : "Аудитория (на русском)"} value={audienceRu} onChange={setAudienceRu} />
          </div>
          <div className="field-pair">
            <Field id="exp-i-kk" label={kk ? "Нұсқаулық (қазақша)" : "Инструкция (на казахском)"} value={instructionKk} onChange={setInstructionKk} multiline lang="kk" />
            <Field id="exp-i-ru" label={kk ? "Нұсқаулық (орысша)" : "Инструкция (на русском)"} value={instructionRu} onChange={setInstructionRu} multiline />
          </div>
          <div className="field-pair">
            <Field id="exp-q-kk" label={kk ? "Сұрақ (қазақша)" : "Вопрос (на казахском)"} value={questionKk} onChange={setQuestionKk} multiline lang="kk" />
            <Field id="exp-q-ru" label={kk ? "Сұрақ (орысша)" : "Вопрос (на русском)"} value={questionRu} onChange={setQuestionRu} multiline />
          </div>
          <div className="field-pair">
            <Field id="exp-c-kk" label={kk ? "Бағалау өлшемдері (қазақша)" : "Критерии оценки (на казахском)"} value={criteriaKk} onChange={setCriteriaKk} lang="kk" />
            <Field id="exp-c-ru" label={kk ? "Бағалау өлшемдері (орысша)" : "Критерии оценки (на русском)"} value={criteriaRu} onChange={setCriteriaRu} />
          </div>
        </div>
      </details>

      <div className="sticky-footer">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? (kk ? "Сақталуда..." : "Сохранение...") : kk ? "Жоба ретінде сақтау" : "Сохранить как черновик"}
        </button>
        <Link href="/cabinet/research" className="btn btn-ghost">
          {kk ? "Болдырмау" : "Отмена"}
        </Link>
        <span className="field-hint">
          {kk ? "Жариялау келесі қадамда." : "Публикация — на следующем шаге."}
        </span>
      </div>
    </form>
  );
}
