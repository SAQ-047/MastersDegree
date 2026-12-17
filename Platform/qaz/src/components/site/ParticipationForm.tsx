"use client";

import { useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { NETWORK_ERROR, apiErrorMessage } from "@/lib/api-errors";

interface ParticipationFormProps {
  locale: Locale;
  token: string;
  title: string;
  instruction: string;
  question: string;
  exprLow: string;
  exprHigh: string;
  clarLow: string;
  clarHigh: string;
  initialStimulusKk: string | null;
  initialSubmitted: boolean;
}

export function ParticipationForm({
  locale,
  token,
  title,
  instruction,
  question,
  exprLow,
  exprHigh,
  clarLow,
  clarHigh,
  initialStimulusKk,
  initialSubmitted,
}: ParticipationFormProps) {
  const [consented, setConsented] = useState(Boolean(initialStimulusKk));
  const [consentChecked, setConsentChecked] = useState(false);
  const [stimulusKk, setStimulusKk] = useState<string | null>(initialStimulusKk);
  const [submitted, setSubmitted] = useState(initialSubmitted);
  const [exited, setExited] = useState(false);

  const [exprScore, setExprScore] = useState<number | null>(null);
  const [clarScore, setClarScore] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConsent() {
    if (!consentChecked) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/participate/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "consent" }),
      });
      const data = (await res.json()) as {
        stimulusKk?: string;
        alreadySubmitted?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setError(apiErrorMessage(data.error, res.status, locale));
        return;
      }
      setStimulusKk(data.stimulusKk ?? null);
      setConsented(true);
      if (data.alreadySubmitted) {
        setSubmitted(true);
      }
    } catch {
      setError(NETWORK_ERROR[locale]);
    } finally {
      setBusy(false);
    }
  }

  async function handleExit() {
    setBusy(true);
    await fetch(`/api/participate/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "exit" }),
    }).catch(() => undefined);
    setBusy(false);
    setExited(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!exprScore || !clarScore) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/participate/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit",
          expressivenessScore: exprScore,
          clarityScore: clarScore,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(apiErrorMessage(data.error, res.status, locale));
        return;
      }
      setSubmitted(true);
    } catch {
      setError(NETWORK_ERROR[locale]);
    } finally {
      setBusy(false);
    }
  }

  if (exited) {
    return (
      <section className="editorial-sheet stack-sm" style={{ padding: "32px" }}>
        <h1>{locale === "kk" ? "Қатысу тоқтатылды" : "Участие прекращено"}</h1>
        <p style={{ color: "var(--ink-muted)" }}>
          {locale === "kk"
            ? "Сіздің бағаларыңыз жіберілген жоқ. Қаласаңыз, басты бетке орала аласыз."
            : "Ваши оценки не отправлены. Вы можете вернуться на главную страницу."}
        </p>
        <div>
          <Link href="/" className="btn btn-secondary">
            {locale === "kk" ? "Басты бетке" : "На главную"}
          </Link>
        </div>
      </section>
    );
  }

  if (submitted) {
    return (
      <section className="editorial-sheet stack-sm" style={{ padding: "32px" }}>
        <span className="badge badge-verified" style={{ alignSelf: "flex-start" }}>
          {locale === "kk" ? "Жауап қабылданды" : "Ответ записан"}
        </span>
        <h1 style={{ fontSize: "1.75rem" }}>
          {locale === "kk" ? "Қатысқаныңыз үшін рақмет!" : "Спасибо за участие!"}
        </h1>
        <p style={{ color: "var(--ink-muted)" }}>
          {locale === "kk"
            ? "Сіздің анонимді бағаңыз зерттеу жиынтығына тіркелді. Бұл сілтеме бойынша қайта жіберу талап етілмейді."
            : "Ваша анонимная оценка сохранена. Повторная отправка по этому назначению не требуется."}
        </p>
        <div>
          <Link href="/" className="btn btn-secondary">
            {locale === "kk" ? "QazStyle Lab басты бетіне өту" : "Перейти в QazStyle Lab"}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="editorial-sheet stack-md" style={{ padding: "32px clamp(18px, 4vw, 40px)" }}>
      <header className="stack-xs">
        <span className="eyebrow">
          {locale === "kk" ? "Анонимді оқырман зерттеуі" : "Анонимное читательское исследование"}
        </span>
        <h1 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)" }}>{title}</h1>
        <p style={{ color: "var(--ink-muted)" }}>{instruction}</p>
      </header>

      {error && (
        <div role="alert" className="alert alert-error">
          {error}
        </div>
      )}

      {!consented ? (
        <div className="stack-md">
          <div
            style={{
              padding: "18px",
              backgroundColor: "var(--bg-paper)",
              border: "1px solid var(--border-hairline)",
              borderRadius: "var(--radius-md)",
            }}
            className="stack-xs"
          >
            <strong>
              {locale === "kk" ? "Қатысуға келісім" : "Согласие на участие"}
            </strong>
            <p style={{ fontSize: "0.9375rem", color: "var(--ink-muted)" }}>
              {locale === "kk"
                ? "Қатысу ерікті және анонимді. Аты-жөніңіз, email немесе телефон сұралмайды. Жауап жіберілгенге дейін кез келген сәтте шыға аласыз."
                : "Участие добровольное и анонимное. ФИО, email и телефон не собираются. Вы можете выйти в любой момент до отправки ответа."}
            </p>
            <label className="row-wrap" style={{ cursor: "pointer", paddingTop: "6px" }}>
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
              />
              <span>
                {locale === "kk"
                  ? "Зерттеу шарттарымен таныстым және қатысуға келісемін"
                  : "Я ознакомился(ась) с условиями и соглашаюсь участвовать"}
              </span>
            </label>
          </div>

          <div className="row-wrap" style={{ justifyContent: "space-between" }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!consentChecked || busy}
              onClick={handleConsent}
            >
              {busy ? "..." : locale === "kk" ? "Мәтінді оқуға өту" : "Перейти к тексту"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleExit} disabled={busy}>
              {locale === "kk" ? "Шығу" : "Выйти"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="stack-md">
          <div
            style={{
              padding: "24px",
              backgroundColor: "var(--bg-paper)",
              border: "1px solid var(--border-hairline)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <p lang="kk" className="reader-prose" style={{ fontSize: "1.1875rem" }}>
              {stimulusKk}
            </p>
          </div>

          <p style={{ fontWeight: 600 }}>{question}</p>

          <fieldset
            style={{
              border: "1px solid var(--border-hairline)",
              borderRadius: "var(--radius-md)",
              padding: "18px",
              margin: 0,
            }}
            className="stack-sm"
          >
            <legend style={{ fontWeight: 600, paddingInline: "6px" }}>
              {locale === "kk" ? "1. Мәнерлілік (1–5)" : "1. Выразительность (1–5)"}
            </legend>
            <div className="row-wrap" style={{ justifyContent: "space-between", fontSize: "0.875rem", color: "var(--ink-muted)" }}>
              <span>1 — {exprLow}</span>
              <span>5 — {exprHigh}</span>
            </div>
            <div className="row-wrap" style={{ gap: "10px" }}>
              {[1, 2, 3, 4, 5].map((val) => (
                <label
                  key={val}
                  style={{
                    flex: "1 1 48px",
                    textAlign: "center",
                    padding: "10px",
                    borderRadius: "var(--radius-sm)",
                    border: `1px solid ${
                      exprScore === val ? "var(--accent-primary)" : "var(--border-strong)"
                    }`,
                    backgroundColor:
                      exprScore === val ? "var(--accent-primary)" : "var(--bg-surface)",
                    color: exprScore === val ? "#fff" : "var(--ink-primary)",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="expressiveness"
                    value={val}
                    checked={exprScore === val}
                    onChange={() => setExprScore(val)}
                    className="sr-radio"
                  />
                  {val}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset
            style={{
              border: "1px solid var(--border-hairline)",
              borderRadius: "var(--radius-md)",
              padding: "18px",
              margin: 0,
            }}
            className="stack-sm"
          >
            <legend style={{ fontWeight: 600, paddingInline: "6px" }}>
              {locale === "kk" ? "2. Түсініктілік (1–5)" : "2. Понятность (1–5)"}
            </legend>
            <div className="row-wrap" style={{ justifyContent: "space-between", fontSize: "0.875rem", color: "var(--ink-muted)" }}>
              <span>1 — {clarLow}</span>
              <span>5 — {clarHigh}</span>
            </div>
            <div className="row-wrap" style={{ gap: "10px" }}>
              {[1, 2, 3, 4, 5].map((val) => (
                <label
                  key={val}
                  style={{
                    flex: "1 1 48px",
                    textAlign: "center",
                    padding: "10px",
                    borderRadius: "var(--radius-sm)",
                    border: `1px solid ${
                      clarScore === val ? "var(--accent-primary)" : "var(--border-strong)"
                    }`,
                    backgroundColor:
                      clarScore === val ? "var(--accent-primary)" : "var(--bg-surface)",
                    color: clarScore === val ? "#fff" : "var(--ink-primary)",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="clarity"
                    value={val}
                    checked={clarScore === val}
                    onChange={() => setClarScore(val)}
                    className="sr-radio"
                  />
                  {val}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="row-wrap" style={{ justifyContent: "space-between" }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!exprScore || !clarScore || busy}
            >
              {busy ? "..." : locale === "kk" ? "Бағаны жіберу" : "Отправить оценку"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleExit} disabled={busy}>
              {locale === "kk" ? "Жібермей шығу" : "Выйти без отправки"}
            </button>
          </div>
        </form>
      )}

      <style jsx>{`
        .sr-radio {
          position: absolute;
          opacity: 0;
          width: 1px;
          height: 1px;
        }
        label:has(.sr-radio:focus-visible) {
          outline: 3px solid var(--accent-primary);
          outline-offset: 2px;
        }
      `}</style>
    </section>
  );
}
