import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { experimentResponses, experimentRounds, experiments, texts, textVersions } from "@/db/schema";
import { canAccessExperiment, canEditTexts, canManageResearch, getCurrentUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/locale.server";
import {
  PAGE_TITLES,
  PUBLISH_STATUS_LABELS,
  ROUND_STATUS_LABELS,
  REVIEW_STATUS_LABELS,
  type Locale,
} from "@/lib/i18n";
import { PageHeader } from "@/components/ui/PageHeader";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.cabinet[locale] };
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="metric">
      <span className="metric-value">{value}</span>
      <span className="metric-label">{label}</span>
    </div>
  );
}

function Steps({ locale, steps }: { locale: Locale; steps: string[] }) {
  return (
    <section className="editorial-sheet stack-sm" style={{ padding: "22px 24px" }}>
      <h2 style={{ fontSize: "1.25rem" }}>{locale === "kk" ? "Қалай бастау керек" : "С чего начать"}</h2>
      <ol className="stack-xs" style={{ margin: 0, paddingLeft: "20px" }}>
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </section>
  );
}

export default async function CabinetOverviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const locale = await getServerLocale();
  const kk = locale === "kk";
  const db = getDb();
  const showTexts = canEditTexts(user);
  const showResearch = canManageResearch(user);

  const textRows = showTexts
    ? (await db.select().from(texts).orderBy(desc(texts.updatedAt))).filter((t) => !t.archivedAt)
    : [];
  const versionRows = showTexts ? await db.select().from(textVersions) : [];
  const titleById = new Map(versionRows.map((v) => [v.id, v.titleKk]));

  const expRows = showResearch
    ? (await db.select().from(experiments).orderBy(desc(experiments.createdAt))).filter((e) =>
        canAccessExperiment(user, e.ownerId, e.isDemo) && !e.archivedAt
      )
    : [];
  const visibleIds = new Set(expRows.map((e) => e.id));
  const roundRows = showResearch
    ? (await db.select().from(experimentRounds)).filter((r) => visibleIds.has(r.experimentId))
    : [];
  const roundIds = new Set(roundRows.map((r) => r.id));
  const responseRows = showResearch
    ? (await db.select({ roundId: experimentResponses.roundId, isDemo: experimentResponses.isDemo }).from(experimentResponses)).filter(
        (r) => roundIds.has(r.roundId)
      )
    : [];

  const publishedTexts = textRows.filter((t) => t.status === "published").length;
  const draftTexts = textRows.length - publishedTexts;
  const needReview = textRows.filter((t) => t.reviewStatus !== "verified").length;
  const openRounds = roundRows.filter((r) => r.status === "published");
  const realResponses = responseRows.filter((r) => !r.isDemo).length;

  const roundsByExp = new Map<string, typeof roundRows>();
  for (const r of roundRows) {
    roundsByExp.set(r.experimentId, [...(roundsByExp.get(r.experimentId) ?? []), r]);
  }

  return (
    <>
    <div className="stack-lg">
      <PageHeader
        title={kk ? `Сәлеметсіз бе, ${user.displayName}` : `Здравствуйте, ${user.displayName}`}
        description={
          kk
            ? "Мұнда сіздің жұмысыңыздың қысқаша көрінісі және жылдам әрекеттер."
            : "Краткая сводка по вашей работе и быстрые действия."
        }
      />

      {showTexts && (
        <section className="stack-md" aria-labelledby="ov-texts">
          <div className="row-wrap" style={{ justifyContent: "space-between" }}>
            <h2 id="ov-texts" style={{ fontSize: "1.375rem" }}>
              {kk ? "Мәтіндер" : "Тексты"}
            </h2>
            <div className="row-wrap">
              <Link href="/cabinet/texts" className="btn btn-secondary btn-sm">
                {kk ? "Барлық мәтіндер" : "Все тексты"}
              </Link>
              <Link href="/cabinet/texts/new" className="btn btn-primary btn-sm">
                {kk ? "+ Мәтін қосу" : "+ Добавить текст"}
              </Link>
            </div>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "16px",
            }}
          >
            <Stat value={publishedTexts} label={kk ? "сайтта жарияланған" : "опубликовано на сайте"} />
            <Stat value={draftTexts} label={kk ? "жоба күйінде" : "в черновиках"} />
            <Stat value={needReview} label={kk ? "тексеруді күтуде" : "ждут проверки"} />
          </div>
          {textRows.length === 0 ? (
            <Steps
              locale={locale}
              steps={
                kk
                  ? [
                      "«Мәтін қосу» түймесін басып, қазақша мәтінді енгізіңіз.",
                      "Мәтіндегі көркемдегіш тәсілдерді белгілеп, түсініктеме жазыңыз.",
                      "Жоба ретінде сақтаңыз, содан кейін сайтта жариялаңыз.",
                    ]
                  : [
                      "Нажмите «Добавить текст» и вставьте текст на казахском языке.",
                      "Выделите в тексте выразительные приёмы и напишите пояснения.",
                      "Сохраните черновик, затем опубликуйте текст на сайте.",
                    ]
              }
            />
          ) : (
            <div className="editorial-sheet" style={{ overflow: "hidden" }}>
              {textRows.slice(0, 5).map((row, idx) => (
                <div
                  key={row.id}
                  className="row-wrap"
                  style={{
                    justifyContent: "space-between",
                    padding: "14px 20px",
                    borderTop: idx === 0 ? "none" : "1px solid var(--border-hairline)",
                  }}
                >
                  <div className="stack-xs" style={{ gap: "2px" }}>
                    <Link href={`/cabinet/texts/${row.id}`} lang="kk" style={{ fontWeight: 600 }}>
                      {(row.currentVersionId && titleById.get(row.currentVersionId)) || row.slug}
                    </Link>
                    <span style={{ fontSize: "0.8125rem", color: "var(--ink-muted)" }}>
                      {REVIEW_STATUS_LABELS[row.reviewStatus][locale]}
                    </span>
                  </div>
                  <span className={`badge ${row.status === "published" ? "badge-verified" : ""}`}>
                    {PUBLISH_STATUS_LABELS[row.status][locale]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {showResearch && (
        <section className="stack-md" aria-labelledby="ov-research">
          <div className="row-wrap" style={{ justifyContent: "space-between" }}>
            <h2 id="ov-research" style={{ fontSize: "1.375rem" }}>
              {kk ? "Зерттеулер" : "Исследования"}
            </h2>
            <div className="row-wrap">
              <Link href="/cabinet/research" className="btn btn-secondary btn-sm">
                {kk ? "Барлық зерттеулер" : "Все исследования"}
              </Link>
              <Link href="/cabinet/research/new" className="btn btn-primary btn-sm">
                {kk ? "+ Жаңа зерттеу" : "+ Новое исследование"}
              </Link>
            </div>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "16px",
            }}
          >
            <Stat value={expRows.length} label={kk ? "зерттеу" : "исследований"} />
            <Stat value={openRounds.length} label={kk ? "ашық жинау" : "раундов с открытым набором"} />
            <Stat value={realResponses} label={kk ? "қатысушылардың жауабы" : "ответов участников"} />
          </div>
          {expRows.length === 0 ? (
            <Steps
              locale={locale}
              steps={
                kk
                  ? [
                      "«Жаңа зерттеу» түймесін басып, төрт мәтін нұсқасын енгізіңіз.",
                      "Раундты жариялап, қатысушыларға сілтемені жіберіңіз.",
                      "Жауаптар келген соң нәтижені қараңыз немесе CSV жүктеңіз.",
                    ]
                  : [
                      "Нажмите «Новое исследование» и введите четыре версии текста.",
                      "Опубликуйте раунд и отправьте участникам ссылку.",
                      "Когда придут ответы, посмотрите результаты или скачайте CSV.",
                    ]
              }
            />
          ) : (
            <div className="editorial-sheet" style={{ overflow: "hidden" }}>
              {expRows.slice(0, 5).map((exp, idx) => {
                const list = roundsByExp.get(exp.id) ?? [];
                const last = list.sort((a, b) => b.roundNumber - a.roundNumber)[0];
                return (
                  <div
                    key={exp.id}
                    className="row-wrap"
                    style={{
                      justifyContent: "space-between",
                      padding: "14px 20px",
                      borderTop: idx === 0 ? "none" : "1px solid var(--border-hairline)",
                    }}
                  >
                    <Link href={`/cabinet/research/${exp.id}`} style={{ fontWeight: 600 }}>
                      {kk ? exp.titleKk : exp.titleRu}
                    </Link>
                    {last && (
                      <span className={`badge ${last.status === "published" ? "badge-verified" : ""}`}>
                        {ROUND_STATUS_LABELS[last.status][locale]}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
    </>
  );
}
