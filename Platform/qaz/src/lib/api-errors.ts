import type { Locale } from "@/lib/i18n";

type Pair = { kk: string; ru: string };

const KNOWN_MESSAGES: Record<string, Pair> = {
  "Slug already exists": {
    kk: "Мұндай мекенжай (slug) бұрыннан бар. Басқа мәнді таңдаңыз.",
    ru: "Такой адрес (slug) уже занят. Выберите другой.",
  },
  "Published text must include at least one valid annotation.": {
    kk: "Жариялау үшін кемінде бір дұрыс белгілеу қосыңыз.",
    ru: "Чтобы опубликовать текст, добавьте хотя бы одну корректную разметку.",
  },
  "Published text requires at least one valid annotation.": {
    kk: "Жариялау үшін кемінде бір дұрыс белгілеу қосыңыз.",
    ru: "Чтобы опубликовать текст, добавьте хотя бы одну корректную разметку.",
  },
  "Only published rounds can be closed.": {
    kk: "Тек жарияланған раундты жабуға болады.",
    ru: "Закрыть можно только опубликованный раунд.",
  },
  "Round is already published or closed.": {
    kk: "Раунд бұрын жарияланған немесе жабылған.",
    ru: "Раунд уже опубликован или закрыт.",
  },
  "All four variants (00, 10, 01, 11) must be filled before publishing.": {
    kk: "Жариялау алдында барлық төрт нұсқаны (00, 10, 01, 11) толтырыңыз.",
    ru: "Перед публикацией заполните все четыре редакции (00, 10, 01, 11).",
  },
  "Published or closed rounds are locked. Create a new round instead.": {
    kk: "Жарияланған немесе жабылған раундты өзгертуге болмайды. Жаңа раунд жасаңыз.",
    ru: "Опубликованный или закрытый раунд изменить нельзя. Создайте новый раунд.",
  },
  "Provide change summary in Kazakh and Russian.": {
    kk: "Өзгерістердің қысқаша сипаттамасын қазақ және орыс тілдерінде жазыңыз.",
    ru: "Опишите изменения кратко на казахском и русском языках.",
  },
  "Text is archived.": {
    kk: "Мәтін мұрағатта. Жариялау үшін алдымен мұрағаттан қайтарыңыз.",
    ru: "Текст в архиве. Чтобы опубликовать, сначала верните его из архива.",
  },
  "Close the open round before archiving.": {
    kk: "Мұрағатқа жібермес бұрын ашық жинауды жабыңыз.",
    ru: "Перед архивацией закройте набор участников в открытом раунде.",
  },
  "Experiment is archived.": {
    kk: "Зерттеу мұрағатта. Жаңа раунд құру үшін алдымен мұрағаттан қайтарыңыз.",
    ru: "Исследование в архиве. Чтобы создать новый раунд, сначала верните его из архива.",
  },
  "Enrollment is closed": {
    kk: "Қатысушыларды жинау аяқталды.",
    ru: "Набор участников завершён.",
  },
  "Invitation not found": {
    kk: "Шақыру сілтемесі табылмады.",
    ru: "Ссылка-приглашение не найдена.",
  },
  "Participation was withdrawn. Consent again before submitting.": {
    kk: "Сіз қатысудан шыққансыз. Бетті жаңартып, келісімді қайта растаңыз.",
    ru: "Вы вышли из участия. Обновите страницу и подтвердите согласие ещё раз.",
  },
  "Consent and variant assignment are required before submitting.": {
    kk: "Жіберу алдында қатысуға келісімді растаңыз.",
    ru: "Перед отправкой подтвердите согласие на участие.",
  },
};

const BY_STATUS: Array<[(status: number) => boolean, Pair]> = [
  [
    (s) => s === 401 || s === 403,
    {
      kk: "Сессия аяқталды немесе рұқсат жоқ. Қайта кіріңіз.",
      ru: "Сессия истекла или нет доступа. Войдите снова.",
    },
  ],
  [
    (s) => s === 404,
    { kk: "Сұралған жазба табылмады.", ru: "Запрошенная запись не найдена." },
  ],
  [
    (s) => s === 400 || s === 422,
    {
      kk: "Енгізілген деректерді тексеріп, қайталап көріңіз.",
      ru: "Проверьте введённые данные и повторите попытку.",
    },
  ],
  [
    (s) => s >= 500,
    {
      kk: "Серверде қате орын алды. Сәлден соң қайталап көріңіз.",
      ru: "Ошибка на сервере. Повторите попытку чуть позже.",
    },
  ],
];

const GENERIC: Pair = {
  kk: "Әрекетті орындау мүмкін болмады. Қайталап көріңіз.",
  ru: "Не удалось выполнить действие. Повторите попытку.",
};

export const NETWORK_ERROR: Pair = {
  kk: "Сервермен байланыс жоқ. Интернетті тексеріп, қайталап көріңіз.",
  ru: "Нет связи с сервером. Проверьте соединение и повторите попытку.",
};

export function apiErrorMessage(
  serverMessage: string | undefined,
  status: number,
  locale: Locale
): string {
  if (serverMessage) {
    const known = KNOWN_MESSAGES[serverMessage.replace(/\.$/, "")] ?? KNOWN_MESSAGES[serverMessage];
    if (known) return known[locale];
  }
  const byStatus = BY_STATUS.find(([match]) => match(status));
  return (byStatus?.[1] ?? GENERIC)[locale];
}
