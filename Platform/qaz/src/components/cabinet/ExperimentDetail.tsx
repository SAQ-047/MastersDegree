"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import type { Genre, RoundStatus, VariantCode } from "@/db/schema";
import { computeWordDiff, VARIANT_CODES, type ScaleSummary } from "@/lib/research";
import { GENRE_LABELS, ROUND_STATUS_LABELS, UI_TEXT, VARIANT_LABELS, type Locale, t } from "@/lib/i18n";
import { NETWORK_ERROR, apiErrorMessage } from "@/lib/api-errors";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { ArchiveButton } from "@/components/cabinet/ArchiveButton";

interface SerializedRound {
  id: string;
  roundNumber: number;
  status: RoundStatus;
  isDemo: boolean;
  inviteToken: string | null;
  changeSummaryKk: string | null;
  changeSummaryRu: string | null;
  instructionKk: string;
  instructionRu: string;
  variants: Record<VariantCode, string>;
  assignmentCount: number;
  completionCount: number;
  expressiveness: ScaleSummary;
  clarity: ScaleSummary;
}

interface ExperimentDetailProps {
  locale: Locale;
  canEdit: boolean;
  experiment: {
    id: string;
    titleKk: string;
    titleRu: string;
    hypothesisKk: string;
    hypothesisRu: string;
    genre: Genre;
    audienceKk: string;
    audienceRu: string;
    isDemo: boolean;
    archived: boolean;
  };
  rounds: SerializedRound[];
}

function ScaleResultsCard({
  locale,
  title,
  summary,
}: {
  locale: Locale;
  title: string;
  summary: ScaleSummary;
}) {
  return (
    <section className="editorial-sheet stack-md" style={{ padding: "24px" }}>
      <div className="row-wrap" style={{ justifyContent: "space-between" }}>
        <h3 style={{ fontSize: "1.25rem" }}>{title}</h3>
        <div className="row-wrap">
          <span className="badge">n = {summary.totalResponses}</span>
          <span className={`badge ${summary.hasSufficientData ? "badge-verified" : "badge-demo"}`}>
            {locale === "kk" ? "Контраст: " : "Контраст: "}
            {summary.hasSufficientData && summary.interactionContrast !== null
              ? `${summary.interactionContrast >= 0 ? "+" : ""}${summary.interactionContrast.toFixed(2)}`
              : t(UI_TEXT.common.insufficientData, locale)}
          </span>
        </div>
      </div>

      {summary.totalResponses > 0 ? (
        <div
          role="img"
          aria-label={`${title} — ${locale === "kk" ? "топтар бойынша орташа мәндер (1–5)" : "средние по группам (1–5)"}`}
          style={{
            padding: "16px",
            backgroundColor: "var(--bg-paper)",
            border: "1px solid var(--border-hairline)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <div className="stack-xs" style={{ gap: "12px" }}>
            {VARIANT_CODES.map((code) => {
              const g = summary.groups[code];
              const pct = g.mean !== null ? (g.mean / 5) * 100 : 0;
              return (
                <div
                  key={code}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "92px minmax(0, 1fr) 86px",
                    gap: "12px",
                    alignItems: "center",
                    fontSize: "0.875rem",
                  }}
                >
                  <strong>
                    {code} (n={g.n})
                  </strong>
                  <div
                    style={{
                      height: "18px",
                      backgroundColor: "var(--bg-subtle)",
                      borderRadius: "4px",
                      overflow: "hidden",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    {g.mean !== null && (
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          backgroundColor: code === "11" ? "var(--accent-primary)" : "#567d71",
                        }}
                      />
                    )}
                  </div>
                  <span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                    {g.mean !== null ? `${g.mean.toFixed(2)} / 5` : "—"}
                  </span>
                </div>
              );
            })}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "0.75rem",
              color: "var(--ink-muted)",
              marginTop: "8px",
              paddingLeft: "104px",
              paddingRight: "98px",
            }}
          >
            <span>1</span>
            <span>2</span>
            <span>3</span>
            <span>4</span>
            <span>5</span>
          </div>
        </div>
      ) : (
        <div className="alert alert-warning">
          {t(UI_TEXT.common.insufficientData, locale)} —{" "}
          {locale === "kk"
            ? "бұл раундта әлі жауаптар жоқ."
            : "в этом раунде пока нет ответов."}
        </div>
      )}

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{locale === "kk" ? "Нұсқа" : "Вариант"}</th>
              <th>n</th>
              <th>{locale === "kk" ? "Орташа" : "Среднее"}</th>
              <th>1</th>
              <th>2</th>
              <th>3</th>
              <th>4</th>
              <th>5</th>
            </tr>
          </thead>
          <tbody>
            {VARIANT_CODES.map((code) => {
              const g = summary.groups[code];
              return (
                <tr key={code}>
                  <td>{VARIANT_LABELS[code][locale]}</td>
                  <td>{g.n}</td>
                  <td>
                    {g.mean !== null
                      ? g.mean.toFixed(2)
                      : t(UI_TEXT.common.insufficientData, locale)}
                  </td>
                  <td>{g.distribution[1]}</td>
                  <td>{g.distribution[2]}</td>
                  <td>{g.distribution[3]}</td>
                  <td>{g.distribution[4]}</td>
                  <td>{g.distribution[5]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ExperimentDetail({
  locale,
  canEdit,
  experiment,
  rounds,
}: ExperimentDetailProps) {
  const router = useRouter();
  const [selectedRoundId, setSelectedRoundId] = useState(rounds[rounds.length - 1]?.id ?? "");
  const activeRound = rounds.find((r) => r.id === selectedRoundId) ?? rounds[0];

  const [instructionKk, setInstructionKk] = useState(activeRound?.instructionKk ?? "");
  const [instructionRu, setInstructionRu] = useState(activeRound?.instructionRu ?? "");
  const [variants, setVariants] = useState<Record<VariantCode, string>>(
    activeRound?.variants ?? { "00": "", "10": "", "01": "", "11": "" }
  );
  const [nextChangeKk, setNextChangeKk] = useState("");
  const [nextChangeRu, setNextChangeRu] = useState("");
  const [showNextRoundForm, setShowNextRoundForm] = useState(false);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { confirm, dialog } = useConfirm(locale);
  const [tab, setTab] = useState<"results" | "texts">(
    rounds[rounds.length - 1]?.status === "draft" ? "texts" : "results"
  );
  const [copied, setCopied] = useState(false);
  const alertRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (errorMsg) alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [errorMsg]);
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => ""
  );

  async function request(url: string, init: RequestInit): Promise<boolean> {
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(url, init);
      if (!res.ok) {
        let serverMessage: string | undefined;
        try {
          serverMessage = ((await res.json()) as { error?: string }).error;
        } catch {
          serverMessage = undefined;
        }
        setErrorMsg(apiErrorMessage(serverMessage, res.status, locale));
        return false;
      }
      return true;
    } catch {
      setErrorMsg(NETWORK_ERROR[locale]);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function copyInvite(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg(
        locale === "kk"
          ? "Көшіру мүмкін болмады. Сілтемені қолмен белгілеп көшіріңіз."
          : "Не удалось скопировать. Выделите ссылку и скопируйте вручную."
      );
    }
  }

  function switchRound(r: SerializedRound) {
    setSelectedRoundId(r.id);
    setTab(r.status === "draft" ? "texts" : "results");
    setInstructionKk(r.instructionKk);
    setInstructionRu(r.instructionRu);
    setVariants(r.variants);
    setFeedback(null);
    setErrorMsg(null);
  }

  async function handleSaveDraft() {
    if (!activeRound) return;
    const ok = await request(`/api/research/rounds/${activeRound.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instructionKk, instructionRu, variants }),
    });
    if (!ok) return;
    setFeedback(locale === "kk" ? "Өзгерістер сақталды." : "Изменения сохранены.");
    router.refresh();
  }

  async function handlePublishRound() {
    if (!activeRound) return;
    const ok = await confirm({
      title: locale === "kk" ? "Раундты жариялау?" : "Опубликовать раунд?",
      message:
        locale === "kk"
          ? "Жарияланғаннан кейін нұсқалар мен нұсқаулықты өзгертуге болмайды. Қатысушыларға арналған сілтеме пайда болады."
          : "После публикации версии текста и инструкцию изменить нельзя. Появится ссылка для участников.",
      confirmLabel: locale === "kk" ? "Жариялау" : "Опубликовать",
    });
    if (!ok) return;
    const done = await request(`/api/research/rounds/${activeRound.id}/publish`, { method: "POST" });
    if (!done) return;
    setFeedback(
      locale === "kk"
        ? "Раунд жарияланды. Төмендегі сілтемені қатысушыларға жіберіңіз."
        : "Раунд опубликован. Отправьте ссылку ниже участникам."
    );
    router.refresh();
  }

  async function handleCloseRound() {
    if (!activeRound) return;
    const ok = await confirm({
      title: locale === "kk" ? "Жинауды жабу?" : "Закрыть набор участников?",
      message:
        locale === "kk"
          ? "Қатысушылар бұл сілтеме бойынша жауап бере алмайды. Жиналған жауаптар сақталады."
          : "Участники больше не смогут отвечать по этой ссылке. Собранные ответы сохранятся.",
      confirmLabel: locale === "kk" ? "Жабу" : "Закрыть набор",
      danger: true,
    });
    if (!ok) return;
    const done = await request(`/api/research/rounds/${activeRound.id}/close`, { method: "POST" });
    if (!done) return;
    setFeedback(locale === "kk" ? "Жинау жабылды." : "Набор участников закрыт.");
    router.refresh();
  }

  async function handleCreateNextRound(e: React.FormEvent) {
    e.preventDefault();
    const done = await request(`/api/research/experiments/${experiment.id}/next-round`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        changeSummaryKk: nextChangeKk.trim(),
        changeSummaryRu: nextChangeRu.trim(),
      }),
    });
    if (!done) return;
    setShowNextRoundForm(false);
    setNextChangeKk("");
    setNextChangeRu("");
    setFeedback(
      locale === "kk"
        ? "Келесі раунд құрылды. Алдыңғы раунд деректері өзгермеді."
        : "Следующий раунд создан. Данные предыдущего раунда не изменились."
    );
    router.refresh();
  }

  if (!activeRound) return null;

  const invitePath = activeRound.inviteToken ? `/participate/${activeRound.inviteToken}` : null;
  const inviteUrl = invitePath ? `${origin}${invitePath}` : null;
  const kk = locale === "kk";
  const nextStep =
    activeRound.status === "draft"
      ? kk
        ? "Келесі қадам: төмендегі төрт нұсқаны тексеріп, раундты жариялаңыз. Содан кейін қатысушыларға арналған сілтеме пайда болады."
        : "Следующий шаг: проверьте четыре версии ниже и опубликуйте раунд. После этого появится ссылка для участников."
      : activeRound.status === "published"
      ? kk
        ? "Келесі қадам: сілтемені қатысушыларға жіберіңіз. Жауап жеткілікті болғанда жинауды жабыңыз."
        : "Следующий шаг: отправьте ссылку участникам. Когда ответов достаточно, закройте набор."
      : kk
      ? "Жинау жабылды. Нәтижені қараңыз, CSV жүктеңіз немесе жаңа раунд құрыңыз."
      : "Набор закрыт. Посмотрите результаты, скачайте CSV или создайте новый раунд.";

  return (
    <div className="stack-md">
      <PageHeader
        crumbsLabel={kk ? "Навигация жолы" : "Навигационная цепочка"}
        crumbs={[
          { label: "Кабинет", href: "/cabinet" },
          { label: kk ? "Зерттеулер" : "Исследования", href: "/cabinet/research" },
          { label: kk ? experiment.titleKk : experiment.titleRu },
        ]}
        title={kk ? experiment.titleKk : experiment.titleRu}
        badges={
          <>
            <span className="badge">{GENRE_LABELS[experiment.genre][locale]}</span>
            {(experiment.isDemo || activeRound.isDemo) && (
              <span className="badge badge-demo">{t(UI_TEXT.common.demoDataBadge, locale)}</span>
            )}
            {experiment.archived && <span className="badge">{kk ? "Мұрағатта" : "В архиве"}</span>}
          </>
        }
        description={
          <>
            <strong>{kk ? "Гипотеза: " : "Гипотеза: "}</strong>
            {kk ? experiment.hypothesisKk : experiment.hypothesisRu}
          </>
        }
        actions={
          <>
            <a href={`/api/research/rounds/${activeRound.id}/export`} className="btn btn-secondary btn-sm">
              {kk ? "CSV жүктеу" : "Скачать CSV"}
            </a>
            {canEdit && !experiment.archived && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowNextRoundForm((v) => !v)}
              >
                {kk ? "+ Келесі раунд" : "+ Следующий раунд"}
              </button>
            )}
          </>
        }
      />

      {experiment.archived && (
        <div className="alert alert-warning row-wrap" style={{ justifyContent: "space-between" }}>
          <span>
            {kk
              ? "Зерттеу мұрағатта: жаңа раунд құруға және жариялауға болмайды. Деректер мен CSV қолжетімді."
              : "Исследование в архиве: нельзя создавать и публиковать раунды. Данные и CSV доступны."}
          </span>
          {canEdit && (
            <ArchiveButton
              url={`/api/research/experiments/${experiment.id}/archive`}
              archived
              locale={locale}
              kind="experiment"
            />
          )}
        </div>
      )}

      {(experiment.isDemo || activeRound.isDemo) && (
        <div className="alert alert-warning">
          <strong>{t(UI_TEXT.common.demoDataBadge, locale)}: </strong>
          {locale === "kk"
            ? "Бұл — интерфейсті және контраст есептеуді көрсетуге арналған үлгі деректер. Магистрлік апробация нәтижесі болып табылмайды."
            : "Это демонстрационная выборка для показа расчёта контраста и выгрузки CSV. Не является апробацией магистерской работы."}
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="alert alert-error" ref={alertRef}>
          {errorMsg}
        </div>
      )}
      {feedback && (
        <div role="status" className="alert alert-success">
          {feedback}
        </div>
      )}

      {rounds.length > 1 && (
        <div className="tabs" role="tablist" aria-label={kk ? "Раундтар" : "Раунды"}>
          {rounds.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              className="tab"
              aria-selected={r.id === activeRound.id}
              onClick={() => switchRound(r)}
            >
              {kk ? `${r.roundNumber}-раунд` : `Раунд ${r.roundNumber}`} · {ROUND_STATUS_LABELS[r.status][kk ? "kk" : "ru"]}
            </button>
          ))}
        </div>
      )}

      {showNextRoundForm && canEdit && (
        <form
          onSubmit={handleCreateNextRound}
          className="editorial-sheet stack-sm"
          style={{ padding: "20px", borderColor: "var(--accent-primary)" }}
        >
          <h2 style={{ fontSize: "1.125rem" }}>
            {locale === "kk" ? "Келесі раундта не өзгереді?" : "Что изменится в следующем раунде?"}
          </h2>
          <div className="field-group">
            <label className="field-label" htmlFor="nr-kk">{kk ? "Не өзгерді (қазақша)" : "Что изменилось (на казахском)"}</label>
            <input
              id="nr-kk"
              className="input"
              required
              value={nextChangeKk}
              onChange={(e) => setNextChangeKk(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="nr-ru">{kk ? "Не өзгерді (орысша)" : "Что изменилось (на русском)"}</label>
            <input
              id="nr-ru"
              className="input"
              required
              value={nextChangeRu}
              onChange={(e) => setNextChangeRu(e.target.value)}
            />
          </div>
          <div className="row-wrap">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {locale === "kk" ? "Құру" : "Создать раунд"}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowNextRoundForm(false)}
            >
              {locale === "kk" ? "Болдырмау" : "Отмена"}
            </button>
          </div>
        </form>
      )}

      <div className="metric-grid">
        <div className="metric">
          <span className="metric-label">{kk ? "Күйі" : "Статус раунда"}</span>
          <span className="metric-value" style={{ fontSize: "1.25rem" }}>
            {ROUND_STATUS_LABELS[activeRound.status][locale]}
          </span>
        </div>
        <div className="metric">
          <span className="metric-value">{activeRound.assignmentCount}</span>
          <span className="metric-label">{kk ? "сауалнаманы ашты" : "открыли анкету"}</span>
        </div>
        <div className="metric">
          <span className="metric-value">{activeRound.completionCount}</span>
          <span className="metric-label">{kk ? "жауап жіберді" : "отправили ответ"}</span>
        </div>
        <div className="metric">
          <span className="metric-value">
            {(activeRound.assignmentCount > 0 ? Math.round((activeRound.completionCount / activeRound.assignmentCount) * 100) : null) === null ? "—" : `${activeRound.assignmentCount > 0 ? Math.round((activeRound.completionCount / activeRound.assignmentCount) * 100) : null}%`}
          </span>
          <span className="metric-label">{kk ? "аяқтағандар үлесі" : "дошли до конца"}</span>
        </div>
      </div>

      <section className="editorial-sheet stack-sm" style={{ padding: "22px" }}>
        <div className="row-wrap" style={{ justifyContent: "space-between" }}>
          <p style={{ margin: 0, flex: "1 1 320px" }}>
            {canEdit ? nextStep : kk ? "Бұл зерттеуді тек қарауға болады." : "Это исследование доступно только для просмотра."}
          </p>
          <div className="row-wrap">
            {canEdit && !experiment.archived && activeRound.status === "draft" && (
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={handlePublishRound}>
                {kk ? "Раундты жариялау" : "Опубликовать раунд"}
              </button>
            )}
            {canEdit && activeRound.status === "published" && (
              <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={handleCloseRound}>
                {kk ? "Жинауды жабу" : "Закрыть набор"}
              </button>
            )}
          </div>
        </div>

        {inviteUrl && activeRound.status === "published" && (
          <div
            style={{
              padding: "12px 14px",
              backgroundColor: "var(--bg-paper)",
              border: "1px solid var(--border-hairline)",
              borderRadius: "var(--radius-sm)",
            }}
            className="stack-xs"
          >
            <span className="eyebrow">
              {kk ? "Қатысушыларға арналған сілтеме" : "Ссылка для участников"}
            </span>
            <div className="row-wrap">
              <input
                readOnly
                className="input"
                style={{ flex: "1 1 280px" }}
                value={inviteUrl}
                aria-label={kk ? "Қатысушыларға арналған сілтеме" : "Ссылка для участников"}
                onFocus={(e) => e.currentTarget.select()}
              />
              <button type="button" className="btn btn-primary btn-sm" onClick={() => copyInvite(inviteUrl)}>
                {copied ? (kk ? "Көшірілді ✓" : "Скопировано ✓") : kk ? "Көшіру" : "Копировать"}
              </button>
              <Link href={invitePath!} target="_blank" className="btn btn-ghost btn-sm">
                {kk ? "Қатысушы көзімен ашу" : "Открыть как участник"}
              </Link>
            </div>
          </div>
        )}

        <p className="field-hint">
          {locale === "kk"
            ? "Анонимді жинауда бір сессия бір ғана жиынтық жібере алады; басқа құрылғыдан қайталану мүмкіндігі толық жойылмайтыны ескеріледі."
            : "При анонимном сборе одна сессия может отправить один комплект ответов; повторы с других устройств без идентификации полностью не исключаются."}
        </p>
      </section>

      <div className="tabs" role="tablist" aria-label={kk ? "Бөлімдер" : "Разделы"}>
        <button type="button" role="tab" className="tab" aria-selected={tab === "results"} onClick={() => setTab("results")}>
          {kk ? "Нәтижелер" : "Результаты"}
        </button>
        <button type="button" role="tab" className="tab" aria-selected={tab === "texts"} onClick={() => setTab("texts")}>
          {kk ? "Мәтін нұсқалары" : "Версии текста"}
        </button>
      </div>

      {tab === "results" && activeRound.status === "draft" && (
        <div className="editorial-sheet stack-sm" style={{ padding: "28px", textAlign: "center" }}>
          <h2 style={{ fontSize: "1.125rem" }}>{kk ? "Нәтиже әлі жоқ" : "Результатов пока нет"}</h2>
          <p style={{ color: "var(--ink-muted)", margin: 0 }}>
            {kk
              ? "Нәтижелер раунд жарияланып, қатысушылар жауап бере бастағаннан кейін пайда болады."
              : "Результаты появятся после публикации раунда, когда участники начнут отвечать."}
          </p>
        </div>
      )}

      {tab === "results" && activeRound.status !== "draft" && (
        <>
          <ScaleResultsCard
            locale={locale}
            title={locale === "kk" ? "Мәнерлілік шкаласы (1–5)" : "Шкала выразительности (1–5)"}
            summary={activeRound.expressiveness}
          />
          <ScaleResultsCard
            locale={locale}
            title={locale === "kk" ? "Түсініктілік шкаласы (1–5)" : "Шкала понятности (1–5)"}
            summary={activeRound.clarity}
          />
          <details className="editorial-sheet" style={{ padding: "16px 22px" }}>
            <summary style={{ cursor: "pointer", fontWeight: 600 }}>
              {kk ? "Нәтижені қалай оқу керек" : "Как читать результаты"}
            </summary>
            <p className="field-hint" style={{ paddingTop: "10px" }}>
              {kk
                ? "Диаграммада әр нұсқа бойынша орташа баға (1–5) көрсетілген. «Контраст» — метафора мен қайталау бірге қолданылғанда әсер жеке-жеке қолданудан қаншалықты өзгеше екенін көрсететін сан: орташа(11) − орташа(10) − орташа(01) + орташа(00). Әр топта жауап болмаса, мән көрсетілмейді."
                : "На диаграмме показана средняя оценка (1–5) по каждой версии. «Контраст» — число, показывающее, насколько совместное действие метафоры и повтора отличается от их действия по отдельности: среднее(11) − среднее(10) − среднее(01) + среднее(00). Пока в какой-то группе нет ответов, значение не показывается."}
            </p>
          </details>
        </>
      )}

      {tab === "results" && rounds.length > 1 && (
        <section className="stack-sm">
          <h2 style={{ fontSize: "1.375rem" }}>
            {locale === "kk" ? "Раундтарды салыстыру" : "Сравнение раундов"}
          </h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{locale === "kk" ? "Раунд" : "Раунд"}</th>
                  <th>{locale === "kk" ? "Өзгертілген шарттар" : "Изменённые условия"}</th>
                  <th>n</th>
                  <th>{locale === "kk" ? "Мәнерлілік контрасты" : "Контраст выразит."}</th>
                  <th>{locale === "kk" ? "Түсініктілік контрасты" : "Контраст понятн."}</th>
                </tr>
              </thead>
              <tbody>
                {rounds.map((r) => (
                  <tr key={r.id}>
                    <td>#{r.roundNumber} · {ROUND_STATUS_LABELS[r.status][locale]}</td>
                    <td>
                      {(locale === "kk" ? r.changeSummaryKk : r.changeSummaryRu) ?? "—"}
                    </td>
                    <td>{r.completionCount}</td>
                    <td>
                      {r.expressiveness.hasSufficientData &&
                      r.expressiveness.interactionContrast !== null
                        ? `${r.expressiveness.interactionContrast >= 0 ? "+" : ""}${r.expressiveness.interactionContrast.toFixed(2)}`
                        : t(UI_TEXT.common.insufficientData, locale)}
                    </td>
                    <td>
                      {r.clarity.hasSufficientData && r.clarity.interactionContrast !== null
                        ? `${r.clarity.interactionContrast >= 0 ? "+" : ""}${r.clarity.interactionContrast.toFixed(2)}`
                        : t(UI_TEXT.common.insufficientData, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "texts" && (
      <section className="editorial-sheet stack-md" style={{ padding: "24px" }}>
        <div className="row-wrap" style={{ justifyContent: "space-between" }}>
          <h2 style={{ fontSize: "1.25rem" }}>
            {locale === "kk" ? "Мәтіннің төрт нұсқасы" : "Четыре версии текста"}
          </h2>
          {canEdit && activeRound.status === "draft" && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy}
              onClick={handleSaveDraft}
            >
              {locale === "kk" ? "Өзгерістерді сақтау" : "Сохранить черновик"}
            </button>
          )}
        </div>

        <p className="field-hint">
          {locale === "kk"
            ? "Жариялау алдында тексеріңіз: фактілер бірдей, нұсқаулық үні бейтарап, төрт нұсқаның көлемі шамалас."
            : "Проверьте перед публикацией: одинаковые факты, нейтральный тон инструкции, сопоставимая длина всех четырёх версий."}
        </p>

        <div className="stack-sm">
          {VARIANT_CODES.map((code) => {
            const textVal = variants[code];
            const diff = code === "00" ? null : computeWordDiff(variants["00"], textVal);
            return (
              <div
                key={code}
                style={{
                  padding: "16px",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: "var(--bg-paper)",
                }}
                className="stack-xs"
              >
                <div className="row-wrap" style={{ justifyContent: "space-between" }}>
                  <strong>{VARIANT_LABELS[code][locale]}</strong>
                  <span style={{ fontSize: "0.8125rem", color: "var(--ink-muted)" }}>
                    {textVal.length} {locale === "kk" ? "таңба" : "симв."}
                  </span>
                </div>

                {canEdit && activeRound.status === "draft" ? (
                  <textarea
                    className="textarea"
                    lang="kk"
                    value={textVal}
                    onChange={(e) => setVariants({ ...variants, [code]: e.target.value })}
                  />
                ) : (
                  <p lang="kk" className="font-serif" style={{ fontSize: "1.0625rem" }}>
                    {textVal}
                  </p>
                )}

                {diff && (
                  <div style={{ fontSize: "0.875rem", color: "var(--ink-muted)" }}>
                    <strong>{locale === "kk" ? "00 нұсқасынан айырмасы: " : "Отличия от 00: "}</strong>
                    <span lang="kk">
                      {diff.map((tok, i) =>
                        tok.type === "added" ? (
                          <span key={i} className="diff-added">
                            {tok.text}
                          </span>
                        ) : tok.type === "removed" ? (
                          <span key={i} className="diff-removed">
                            {tok.text}
                          </span>
                        ) : (
                          <span key={i}>{tok.text}</span>
                        )
                      )}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      )}
      {dialog}
    </div>
  );
}
