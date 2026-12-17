import type { Locale } from "@/lib/i18n";
import { THESIS_TITLES } from "@/lib/i18n";
import { MethodologyEditor } from "@/components/cabinet/MethodologyEditor";
import type { getMethodologyNote } from "@/lib/queries";

type MethodologyNote = NonNullable<Awaited<ReturnType<typeof getMethodologyNote>>>;

export function MethodologyContent({
  locale,
  note,
  canEdit,
}: {
  locale: Locale;
  note: MethodologyNote | null | undefined;
  canEdit: boolean;
}) {
  return (
    <>

    <section className="stack-md" aria-labelledby="how-it-works">
      <div className="stack-xs">
        <h2 id="how-it-works" style={{ fontSize: "1.5rem" }}>
          {locale === "kk" ? "Зерттеу қалай жүреді" : "Как проходит исследование"}
        </h2>
        <p style={{ color: "var(--ink-muted)", maxWidth: "62ch" }}>
          {locale === "kk"
            ? "Біз бір хабарламаны бірнеше тәсілмен жазып, оқырмандар оны қалай қабылдайтынын салыстырамыз."
            : "Мы пишем одно и то же сообщение разными способами и сравниваем, как его воспринимают читатели."}
        </p>
      </div>
      <ol
        className="stack-sm"
        style={{ margin: 0, paddingLeft: "20px", maxWidth: "68ch" }}
      >
        <li>
          <strong>{locale === "kk" ? "Төрт нұсқа. " : "Четыре версии. "}</strong>
          {locale === "kk"
            ? "Мәтіннің мазмұны бірдей, тек стилі өзгереді: қарапайым нұсқа, метафора қосылған, қайталау қосылған және екеуі де бар нұсқа."
            : "Содержание текста одинаковое, меняется только стиль: простая версия, с метафорой, с повтором и с обоими приёмами."}
        </li>
        <li>
          <strong>{locale === "kk" ? "Екі баға. " : "Две оценки. "}</strong>
          {locale === "kk"
            ? "Қатысушы өзіне бір нұсқаны оқып, мәнерлілігі мен түсініктілігін 1-ден 5-ке дейін бағалайды. Аты-жөні сұралмайды."
            : "Участник читает одну версию и оценивает её выразительность и понятность от 1 до 5. Имя не спрашивается."}
        </li>
        <li>
          <strong>{locale === "kk" ? "Салыстыру. " : "Сравнение. "}</strong>
          {locale === "kk"
            ? "Орташа бағаларды салыстырып, екі тәсілдің бірге қолданылуы жеке қолданудан өзгеше әсер ете ме, соны қараймыз."
            : "Мы сравниваем средние оценки и смотрим, действуют ли два приёма вместе иначе, чем по отдельности."}
        </li>
      </ol>
      <p style={{ fontSize: "0.9375rem", color: "var(--ink-muted)", maxWidth: "68ch" }}>
        {locale === "kk"
          ? "Нәтижелер сипаттамалық сипатта беріледі. «Демонстрациялық деректер» белгісі бар үлгілер нақты зерттеу нәтижесі емес."
          : "Результаты носят описательный характер. Примеры с пометкой «Демонстрационные данные» не являются итогами реального исследования."}
      </p>
    </section>

    <section className="editorial-sheet stack-sm" style={{ padding: "24px 28px" }}>
      <span className="eyebrow">
        {locale === "kk" ? "Магистрлік диссертация тақырыбы" : "Тема магистерской работы"}
      </span>
      <p lang="kk" className="font-serif" style={{ fontSize: "1.1875rem", lineHeight: 1.5 }}>
        «{THESIS_TITLES.kk}»
      </p>
      <p lang="ru" style={{ fontSize: "0.9375rem", color: "var(--ink-muted)", lineHeight: 1.55 }}>
        «{THESIS_TITLES.ru}»
      </p>
    </section>

    {note && (
      <MethodologyEditor
        locale={locale}
        canEdit={canEdit}
        initial={{
          operationalizationKk: note.operationalizationKk,
          operationalizationRu: note.operationalizationRu,
          hypothesesKk: note.hypothesesKk,
          hypothesesRu: note.hypothesesRu,
          interpretationLimitsKk: note.interpretationLimitsKk,
          interpretationLimitsRu: note.interpretationLimitsRu,
        }}
      />
    )}

    <details className="stack-md methodology-tech">
      <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: "1.125rem" }}>
        {locale === "kk"
          ? "Зерттеушілерге: есептеу және деректер форматы"
          : "Для исследователей: расчёт и формат данных"}
      </summary>
      <div className="stack-lg" style={{ paddingTop: "20px" }}>
    <section className="editorial-sheet stack-sm" style={{ padding: "24px 28px" }}>
      <h2 style={{ fontSize: "1.375rem" }}>
        {locale === "kk"
          ? "Өзара әрекеттесу контрастын есептеу ережесі"
          : "Правило расчёта контраста взаимодействия"}
      </h2>
      <p>
        {locale === "kk"
          ? "Төрт топтың (00 — бастапқы, 10 — метафора, 01 — қайталау, 11 — екі тәсіл) әрқайсысы мәнерлілік пен түсініктілікті 1–5 шкаласымен бағалайды. Контраст формуласы:"
          : "Все четыре группы (00 — исходная, 10 — метафора, 01 — повтор, 11 — оба приёма) оценивают выразительность и понятность по шкалам 1–5. Формула контраста:"}
      </p>
      <pre
        style={{
          margin: 0,
          padding: "14px 16px",
          backgroundColor: "var(--bg-paper)",
          border: "1px solid var(--border-hairline)",
          borderRadius: "var(--radius-sm)",
          overflowX: "auto",
          fontSize: "0.9375rem",
        }}
      >
        contrast = mean(11) - mean(10) - mean(01) + mean(00)
      </pre>
      <p style={{ fontSize: "0.9375rem", color: "var(--ink-muted)" }}>
        {locale === "kk"
          ? "Бақылау мысалы: 2,0 / 2,8 / 2,5 / 3,8 мәндерінде 3,8 − 2,8 − 2,5 + 2,0 = +0,5 балл. Кез келген топ бос болса, нөлдің орнына «Дерек жеткіліксіз» күйі көрсетіледі."
          : "Контрольный пример: при значениях 2,0 / 2,8 / 2,5 / 3,8 получаем 3,8 − 2,8 − 2,5 + 2,0 = +0,5 балла. Если хотя бы одна группа пуста, выводится «Недостаточно данных» вместо нуля."}
      </p>
    </section>

    <section className="stack-sm">
      <h2 style={{ fontSize: "1.375rem" }}>
        {locale === "kk" ? "CSV экспорт өрістерінің сипаттамасы (UTF-8)" : "Словарь полей CSV-экспорта (UTF-8)"}
      </h2>
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{locale === "kk" ? "Өріс" : "Поле"}</th>
              <th>{locale === "kk" ? "Сипаттамасы" : "Описание"}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>round_id</code> / <code>round_number</code></td>
              <td>{locale === "kk" ? "Раунд идентификаторы және реттік нөмірі" : "Идентификатор и номер раунда"}</td>
            </tr>
            <tr>
              <td><code>data_origin</code> / <code>is_demo</code></td>
              <td>
                {locale === "kk"
                  ? "Дерек көзі: demo (демонстрациялық) немесе participant (шақырылған қатысушы). Есептеулерде араласпайды."
                  : "Источник данных: demo (демонстрационные) или participant (приглашённые участники). Не смешиваются в расчётах."}
              </td>
            </tr>
            <tr>
              <td><code>variant_code</code></td>
              <td><code>00</code>, <code>10</code>, <code>01</code>, <code>11</code></td>
            </tr>
            <tr>
              <td><code>has_metaphor</code> / <code>has_repetition</code></td>
              <td>{locale === "kk" ? "Тәсіл жалаушалары (0 немесе 1)" : "Флаги приёмов (0 или 1)"}</td>
            </tr>
            <tr>
              <td><code>expressiveness_score</code> / <code>clarity_score</code></td>
              <td>{locale === "kk" ? "1-ден 5-ке дейінгі бағалар" : "Оценки по шкалам от 1 до 5"}</td>
            </tr>
            <tr>
              <td><code>submitted_at</code></td>
              <td>{locale === "kk" ? "Жауап жіберілген уақыт (ISO-8601 UTC), байланыс деректері жоқ" : "Время отправки (ISO-8601 UTC), без контактных данных"}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section className="editorial-sheet stack-xs" style={{ padding: "24px 28px" }}>
      <h2 style={{ fontSize: "1.375rem" }}>
        {locale === "kk" ? "Мәтін дереккөздері және индекстеу ережесі" : "Источники контента и правило индексов"}
      </h2>
      <p style={{ fontSize: "0.9375rem", color: "var(--ink-muted)" }}>
        {locale === "kk"
          ? "Платформадағы 15 бастапқы мәтін «Оқу үлгісі» ретінде әзірленген түпнұсқа оқу фрагменттері болып табылады. Аннотациялардың startOffset және endOffset мәндері браузерде, API-де және PostgreSQL базасында бірыңғай UTF-16 кодтық бірліктері бойынша (LF жол үзілімімен) сақталады."
          : "15 базовых текстов коллекции — оригинальные учебные фрагменты с меткой «Учебный пример». Диапазоны аннотаций (startOffset, endOffset) используют единое правило 0-индексации UTF-16 code units (с нормализацией переводов строк LF) в браузере, API и PostgreSQL."}
      </p>
    </section>
      </div>
    </details>

    </>
  );
}
