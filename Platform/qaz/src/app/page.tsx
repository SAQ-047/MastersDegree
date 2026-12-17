import Link from "next/link";
import { getServerLocale } from "@/lib/locale.server";
import {
  CONTEXT_LABELS,
  DEVICE_LABELS,
  GENRE_LABELS,
  UI_TEXT,
  t,
} from "@/lib/i18n";
import {
  getPublishedTextBySlug,
  listPublishedExercises,
  listPublishedTexts,
} from "@/lib/queries";
import { HomeInteractiveFragment } from "@/components/site/HomeInteractiveFragment";
import { IconArrow } from "@/components/ui/Icons";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const locale = await getServerLocale();
  const kk = locale === "kk";
  const featured = await getPublishedTextBySlug("auyldagy-bilim-shamy");
  const allTexts = await listPublishedTexts();
  const exercises = await listPublishedExercises();

  const curatedTexts = allTexts.slice(0, 4);
  const libraryTrio = allTexts.filter((item) => item.themeKey === "library_opening");

  const interdisciplinaryActions = {
    artistic: {
      kk: "Образды тауып, оның кейіпкер мен оқиға реңкіне қалай әсер ететінін түсіндіріңіз.",
      ru: "Найти образ и объяснить, как он влияет на тон и восприятие героя и события.",
    },
    publicistic: {
      kk: "Оқиғаның екі берілу нұсқасын салыстырып, жаңалық пен авторлық бағанға сай түрін таңдаңыз.",
      ru: "Сравнить две подачи события и решить, какая формулировка уместна в новости или авторской колонке.",
    },
    educational: {
      kk: "Мәтінді берілген аудиторияға бейімдеп, өз шешіміңізді оқу талдауымен салыстырыңыз.",
      ru: "Адаптировать текст для заданной аудитории и сопоставить свой выбор с учебным разбором.",
    },
  };

  const steps = [
    {
      href: featured ? `/texts/${featured.slug}` : "/texts",
      title: kk ? "Оқыңыз және талдаңыз" : "Читайте и разбирайте",
      text: kk
        ? "Мәтіндегі метафора, эпитет, қайталау мен риторикалық сұрақты басып, түсіндірмесін көріңіз."
        : "Нажимайте на метафоры, эпитеты, повторы и риторические вопросы и читайте пояснение в контексте.",
    },
    {
      href: "/lab",
      title: kk ? "Нұсқаларды салыстырыңыз" : "Сравнивайте версии",
      text: kk
        ? "Тәсілдерді қосып-өшіріп, бір хабарламаның төрт нұсқасындағы айырмашылықты көріңіз."
        : "Включайте и отключайте приёмы и смотрите, чем различаются четыре версии одного сообщения.",
    },
    {
      href: "/exercises",
      title: kk ? "Жаттығу жасаңыз" : "Тренируйтесь",
      text: kk
        ? "Мәтіннен тәсілді тауып, жауабыңызды тексеріп, үлгі талдаумен салыстырыңыз."
        : "Найдите приём в тексте, проверьте ответ и сравните его с образцом разбора.",
    },
  ];

  return (
    <>
      <section className="home-hero">
        <div className="container hero-grid">
          <div className="stack-md hero-copy">
            <h1 className="hero-title">{t(UI_TEXT.home.heroTitle, locale)}</h1>
            <p className="hero-lead">{t(UI_TEXT.home.heroLead, locale)}</p>
            <div className="row-wrap">
              <Link
                href={featured ? `/texts/${featured.slug}` : "/texts"}
                className="btn btn-primary btn-lg"
              >
                {t(UI_TEXT.home.heroCta, locale)}
              </Link>
              <Link href="/lab" className="btn btn-secondary btn-lg">
                {t(UI_TEXT.home.secondaryCta, locale)}
              </Link>
            </div>
            <dl className="hero-stats">
              <div>
                <dt>{allTexts.length}</dt>
                <dd>{kk ? "оқу мәтіні" : "учебных текстов"}</dd>
              </div>
              <div>
                <dt>4</dt>
                <dd>{kk ? "стилистикалық тәсіл" : "стилистических приёма"}</dd>
              </div>
              <div>
                <dt>{exercises.length}</dt>
                <dd>{kk ? "жаттығу" : "упражнений"}</dd>
              </div>
            </dl>
          </div>

          {featured && (
            <HomeInteractiveFragment
              locale={locale}
              slug={featured.slug}
              titleKk={featured.titleKk}
              bodyKk={featured.bodyKk}
              annotations={featured.annotations}
            />
          )}
        </div>
      </section>

      <div className="container home-sections">
        <section className="home-section" aria-labelledby="how-title">
          <div className="home-section-head">
            <span className="eyebrow">{kk ? "Қалай жұмыс істейді" : "Как это работает"}</span>
            <h2 id="how-title">
              {kk ? "Үш қадам: оқу, салыстыру, жаттығу" : "Три шага: читать, сравнивать, тренироваться"}
            </h2>
          </div>
          <div className="feature-grid">
            {steps.map((step, i) => (
              <Link key={step.href} href={step.href} className="feature-card">
                <span className="feature-step">{String(i + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                <span className="feature-link">
                  {kk ? "Ашу" : "Открыть"} <IconArrow />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="home-section" aria-labelledby="compare-title">
          <div className="home-section-head">
            <span className="eyebrow">{t(UI_TEXT.nav.lab, locale)}</span>
            <h2 id="compare-title">{t(UI_TEXT.home.comparisonHeading, locale)}</h2>
            <p>{t(UI_TEXT.home.comparisonSub, locale)}</p>
          </div>

          <div className="compare-grid">
            <article className="compare-card">
              <span className="compare-tag">
                {kk ? "Бейтарап нұсқа" : "Нейтральная версия"}
              </span>
              <p lang="kk" className="compare-text">
                «Ауылда жаңа кітапхана ашылды»
              </p>
              <p className="compare-note">
                {kk
                  ? "Нақты деректі артық бояусыз жеткізеді — ресми жаңалық пен анықтамаға лайық."
                  : "Передаёт факт без образного усиления — уместно для новостной сводки и справки."}
              </p>
            </article>
            <article className="compare-card compare-card-accent">
              <span className="compare-tag compare-tag-accent">
                {kk ? "Метафора қосылған нұсқа" : "Версия с метафорой"}
              </span>
              <p lang="kk" className="compare-text">
                «Ауылда{" "}
                <span className="ann-span ann-span-metaphor" style={{ cursor: "default" }}>
                  білімнің жаңа шамы жанды
                </span>
                »
              </p>
              <p className="compare-note">
                {kk
                  ? "Кітапхананы жарық көзіне теңейтін метафора оқиғаға рухани және эмоционалдық реңк береді."
                  : "Метафора светильника знаний придаёт событию духовный масштаб и эмоциональную теплоту."}
              </p>
            </article>
          </div>

          <div>
            <Link href="/lab" className="btn btn-secondary">
              {t(UI_TEXT.home.openLabLink, locale)}
            </Link>
          </div>
        </section>

        <section className="home-section" aria-labelledby="inter-title">
          <div className="home-section-head">
            <span className="eyebrow">{kk ? "Пәнаралық модель" : "Междисциплинарная интеграция"}</span>
            <h2 id="inter-title">{t(UI_TEXT.home.interdisciplinaryHeading, locale)}</h2>
          </div>

          <div className="feature-grid">
            {(["artistic", "publicistic", "educational"] as const).map((genre) => {
              const linked = libraryTrio.find((item) => item.genre === genre);
              return (
                <article key={genre} className="info-card">
                  <span className="badge badge-verified">{CONTEXT_LABELS[genre][locale]}</span>
                  <h3 lang="kk">{linked ? linked.titleKk : GENRE_LABELS[genre][locale]}</h3>
                  <p>{interdisciplinaryActions[genre][locale]}</p>
                  {linked && (
                    <Link href={`/texts/${linked.slug}`} className="feature-link">
                      {t(UI_TEXT.common.readMore, locale)}
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className="home-section" aria-labelledby="coll-title">
          <div className="home-section-head home-section-head-row">
            <h2 id="coll-title">{t(UI_TEXT.home.collectionHeading, locale)}</h2>
            <Link href="/texts" className="btn btn-secondary btn-sm">
              {t(UI_TEXT.home.allTextsLink, locale)}
            </Link>
          </div>

          <div className="list-card">
            {curatedTexts.map((item) => (
              <Link key={item.id} href={`/texts/${item.slug}`} className="list-row">
                <div className="stack-xs" style={{ gap: "6px", minWidth: 0 }}>
                  <div className="row-wrap" style={{ gap: "8px" }}>
                    <span className="badge">{GENRE_LABELS[item.genre][locale]}</span>
                    {item.devices.slice(0, 3).map((d) => (
                      <span key={d} className={`badge device-badge-${d}`}>
                        {DEVICE_LABELS[d][locale]}
                      </span>
                    ))}
                  </div>
                  <h3 lang="kk">{item.titleKk}</h3>
                  <p lang="kk">{item.excerptKk}</p>
                </div>
                <span className="list-row-cta">
                  {kk ? "Талдау" : "Разбор"} <IconArrow />
                </span>
              </Link>
            ))}
          </div>
        </section>

      </div>
    </>
  );
}
