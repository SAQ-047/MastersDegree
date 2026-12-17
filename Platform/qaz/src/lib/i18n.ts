import type { DeviceType, Genre, ReviewStatus } from "@/db/schema";

export type Locale = "kk" | "ru";
export const LOCALE_COOKIE_NAME = "qaz_locale";

export const THESIS_TITLES: Record<Locale, string> = {
  kk: "Қазақ тілі экспрессивтік стилистикасын пәнаралық біріктіру және синергетикалық модельдеуге негізделген цифрлық платформаны жобалау және дайындау",
  ru: "Проектирование и разработка цифровой платформы для междисциплинарной интеграции экспрессивной стилистики казахского языка и синергетического моделирования",
};

export const GENRE_LABELS: Record<Genre, Record<Locale, string>> = {
  artistic: { kk: "Көркем", ru: "Художественный" },
  publicistic: { kk: "Публицистикалық", ru: "Публицистический" },
  educational: { kk: "Оқу", ru: "Учебный" },
};

export const CONTEXT_LABELS: Record<Genre, Record<Locale, string>> = {
  artistic: { kk: "Әдебиет", ru: "Литература" },
  publicistic: { kk: "Журналистика", ru: "Журналистика" },
  educational: { kk: "Педагогика", ru: "Педагогика" },
};

export const DEVICE_LABELS: Record<DeviceType, Record<Locale, string>> = {
  metaphor: { kk: "Метафора", ru: "Метафора" },
  epithet: { kk: "Эпитет", ru: "Эпитет" },
  repetition: { kk: "Қайталау", ru: "Повтор" },
  rhetorical_question: { kk: "Риторикалық сұрақ", ru: "Риторический вопрос" },
};

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, Record<Locale, string>> = {
  draft: { kk: "Жоба", ru: "Черновик" },
  in_review: { kk: "Тексеруде", ru: "На проверке" },
  verified: { kk: "Тексерілген", ru: "Проверено" },
};

export const VARIANT_LABELS: Record<"00" | "10" | "01" | "11", Record<Locale, string>> = {
  "00": { kk: "00 — Бастапқы (бейтарап)", ru: "00 — Исходная (нейтральная)" },
  "10": { kk: "10 — Метафора", ru: "10 — Метафора" },
  "01": { kk: "01 — Қайталау", ru: "01 — Повтор" },
  "11": { kk: "11 — Метафора + Қайталау", ru: "11 — Метафора + Повтор" },
};

export const ROLE_LABELS: Record<"teacher" | "researcher" | "admin", Record<Locale, string>> = {
  teacher: { kk: "Оқытушы", ru: "Преподаватель" },
  researcher: { kk: "Зерттеуші", ru: "Исследователь" },
  admin: { kk: "Әкімші", ru: "Администратор" },
};

export const ROUND_STATUS_LABELS: Record<"draft" | "published" | "closed", Record<Locale, string>> = {
  draft: { kk: "Жоба", ru: "Черновик" },
  published: { kk: "Жинау ашық", ru: "Набор открыт" },
  closed: { kk: "Жинау жабық", ru: "Набор закрыт" },
};

export const PUBLISH_STATUS_LABELS: Record<"draft" | "published", Record<Locale, string>> = {
  draft: { kk: "Жоба", ru: "Черновик" },
  published: { kk: "Жарияланған", ru: "Опубликован" },
};

export const PAGE_TITLES = {
  cabinet: { kk: "Жұмыс кабинеті", ru: "Рабочий кабинет" },
  texts: { kk: "Мәтіндер", ru: "Тексты" },
  lab: { kk: "Зертхана", ru: "Лаборатория" },
  exercises: { kk: "Тапсырмалар", ru: "Упражнения" },
  methodology: { kk: "Әдістеме", ru: "Методика" },
  login: { kk: "Кіру", ru: "Вход" },
  participate: { kk: "Оқырман зерттеуі", ru: "Читательское исследование" },
  cabinetTexts: { kk: "Мәтіндер және белгілеу", ru: "Тексты и разметка" },
  cabinetResearch: { kk: "Зерттеулер", ru: "Исследования" },
  newText: { kk: "Жаңа мәтін", ru: "Новый текст" },
  newExperiment: { kk: "Жаңа зерттеу", ru: "Новое исследование" },
} as const;

export const UI_TEXT = {
  nav: {
    texts: { kk: "Мәтіндер", ru: "Тексты" },
    lab: { kk: "Зертхана", ru: "Лаборатория" },
    exercises: { kk: "Тапсырмалар", ru: "Упражнения" },
    methodology: { kk: "Әдістеме", ru: "Методика" },
    cabinet: { kk: "Кабинет", ru: "Кабинет" },
    login: { kk: "Кіру", ru: "Войти" },
    logout: { kk: "Шығу", ru: "Выйти" },
  },
  home: {
    heroTitle: {
      kk: "Қазақ тілі стилистикасының зертханасы",
      ru: "Лаборатория стилистики казахского языка",
    },
    heroLead: {
      kk: "Қазақ мәтініндегі көркемдегіш тәсілдерді контексте талдаңыз, нұсқаларды салыстырыңыз және оқырман қабылдауын зерттеңіз.",
      ru: "Разбирайте выразительные приёмы в казахском тексте, сравнивайте редакции и исследуйте восприятие читателей.",
    },
    heroCta: {
      kk: "Мәтінді талдау",
      ru: "Разобрать текст",
    },
    secondaryCta: {
      kk: "Зертханада салыстыру",
      ru: "Сравнить в лаборатории",
    },
    sampleLabel: {
      kk: "Интерактивті үзінді · Бөлектелген сөзді басыңыз",
      ru: "Интерактивный фрагмент · Нажмите на выделенный оборот",
    },
    collectionHeading: {
      kk: "Таңдаулы оқу мәтіндері",
      ru: "Подборка учебных текстов",
    },
    allTextsLink: {
      kk: "Барлық мәтіндер →",
      ru: "Все тексты →",
    },
    comparisonHeading: {
      kk: "Бір оқиға — екі стилистикалық шешім",
      ru: "Одно событие — два стилистических решения",
    },
    comparisonSub: {
      kk: "Ауылдағы кітапхананың ашылуы туралы сөйлем бейтарап хабардан бейнелі орамға қалай ауысады:",
      ru: "Как сообщение об открытии библиотеки в ауле переходит от нейтральной констатации к образному высказыванию:",
    },
    openLabLink: {
      kk: "Төрт нұсқаны зертханада ашу →",
      ru: "Открыть четыре версии в лаборатории →",
    },
    interdisciplinaryHeading: {
      kk: "Пәнаралық байланыс: бір сюжет — үш контекст",
      ru: "Междисциплинарная интеграция: один сюжет — три контекста",
    },
  },
  common: {
    learningExample: { kk: "Оқу үлгісі", ru: "Учебный пример" },
    demoDataBadge: { kk: "Демонстрациялық деректер", ru: "Демонстрационные данные" },
    insufficientData: { kk: "Дерек жеткіліксіз", ru: "Недостаточно данных" },
    resetFilters: { kk: "Сүзгілерді тазалау", ru: "Сбросить фильтры" },
    backToCollection: { kk: "← Мәтіндер тізіміне оралу", ru: "← Вернуться к коллекции" },
    sourceLabel: { kk: "Дереккөз", ru: "Источник" },
    readMore: { kk: "Оқу және талдау →", ru: "Читать и разбирать →" },
    ruNoteToggle: { kk: "Орысша түсіндірме", ru: "Пояснение на русском" },
    disputedBadge: { kk: "Нақтылауды қажет етеді", ru: "Требует уточнения" },
  },
} as const;

export function t(pair: { kk: string; ru: string }, locale: Locale): string {
  return pair[locale];
}
