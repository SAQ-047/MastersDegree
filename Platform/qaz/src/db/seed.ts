import crypto from "crypto";
import { eq } from "drizzle-orm";
import { getDb, closeDb } from "./index";
import {
  users,
  texts,
  textVersions,
  annotations,
  exercises,
  labScenarios,
  experiments,
  experimentRounds,
  experimentVariants,
  experimentAssignments,
  experimentResponses,
  methodologyNotes,
  type VariantCode,
} from "./schema";
import { SEED_TEXTS } from "./seed-data";
import { findQuoteOffset, normalizeTextForOffsets } from "../lib/annotations";
import { hashPassword } from "../lib/auth";
import { loadEnvFile } from "./load-env";

async function seed() {
  loadEnvFile();
  const db = getDb();

  console.log("Seeding QazStyle Lab database...");

  const systemEmail = "editorial-system@qazstyle.local";
  let [owner] = await db.select().from(users).where(eq(users.email, systemEmail)).limit(1);
  if (!owner) {
    const randomUnusablePass = crypto.randomBytes(32).toString("hex");
    [owner] = await db
      .insert(users)
      .values({
        email: systemEmail,
        passwordHash: hashPassword(randomUnusablePass),
        displayName: "QazStyle Editorial System",
        role: "admin",
      })
      .returning();
  }

  const textIdBySlug = new Map<string, { textId: string; versionId: string; annotationIds: string[] }>();

  for (const item of SEED_TEXTS) {
    const existing = await db.select().from(texts).where(eq(texts.slug, item.slug)).limit(1);
    if (existing.length > 0 && existing[0].currentVersionId) {
      const existingAnns = await db
        .select()
        .from(annotations)
        .where(eq(annotations.textVersionId, existing[0].currentVersionId));
      textIdBySlug.set(item.slug, {
        textId: existing[0].id,
        versionId: existing[0].currentVersionId,
        annotationIds: existingAnns.map((a) => a.id),
      });
      continue;
    }

    const [createdText] = await db
      .insert(texts)
      .values({
        slug: item.slug,
        genre: item.genre,
        themeKey: item.themeKey ?? null,
        isLearningExample: true,
        sourceTitle: "Оқу үлгісі · QazStyle Lab",
        sourceAuthor: "Редакциялық оқу жинағы",
        sourceBasis: "Оқу-әдістемелік мақсатта әзірленген түпнұсқа үлгі",
        status: "published",
        reviewStatus: item.reviewStatus,
        authorId: owner.id,
      })
      .returning();

    const bodyNormalized = normalizeTextForOffsets(item.bodyKk);
    const [createdVersion] = await db
      .insert(textVersions)
      .values({
        textId: createdText.id,
        versionNumber: 1,
        titleKk: item.titleKk,
        titleRu: item.titleRu,
        summaryKk: item.summaryKk,
        summaryRu: item.summaryRu,
        bodyKk: bodyNormalized,
        isPublished: true,
        createdById: owner.id,
      })
      .returning();

    await db
      .update(texts)
      .set({ currentVersionId: createdVersion.id })
      .where(eq(texts.id, createdText.id));

    const annIds: string[] = [];
    for (const ann of item.annotations) {
      const { startOffset, endOffset } = findQuoteOffset(
        bodyNormalized,
        ann.quote,
        ann.occurrence ?? 0
      );
      const [createdAnn] = await db
        .insert(annotations)
        .values({
          textVersionId: createdVersion.id,
          startOffset,
          endOffset,
          quote: ann.quote,
          deviceType: ann.deviceType,
          explanationKk: ann.explanationKk,
          explanationRu: ann.explanationRu,
          isDisputed: ann.isDisputed ?? false,
          disputeNoteKk: ann.disputeNoteKk ?? null,
          disputeNoteRu: ann.disputeNoteRu ?? null,
        })
        .returning();
      annIds.push(createdAnn.id);
    }

    textIdBySlug.set(item.slug, {
      textId: createdText.id,
      versionId: createdVersion.id,
      annotationIds: annIds,
    });
  }

  const existingExercises = await db.select().from(exercises).limit(1);
  if (existingExercises.length === 0) {
    const libArt = textIdBySlug.get("auyldagy-bilim-shamy")!;
    const dombyraArt = textIdBySlug.get("dombyra-unindegi-zhol")!;
    const libPub = textIdBySlug.get("auyl-kitaphanasy-turaly-bagan")!;
    const cityPub = textIdBySlug.get("qala-agashy-men-taza-aua")!;
    const libEdu = textIdBySlug.get("kitaphana-matinin-beiimdeu")!;
    const metaEdu = textIdBySlug.get("metafora-men-teneu-aiyrmasy")!;
    const repEdu = textIdBySlug.get("qaitalaudyn-yrgaqtyq-qyzmeti")!;

    await db.insert(exercises).values([
      {
        textId: libArt.textId,
        textVersionId: libArt.versionId,
        genre: "artistic",
        exerciseType: "find_fragment",
        promptKk: "Мәтіннен кітапхананың ашылуын рухани жарықпен салыстыратын метафораны басып таңдаңыз.",
        promptRu: "Нажмите в тексте на метафору, которая уподобляет открытие библиотеки духовному свету.",
        targetAnnotationId: libArt.annotationIds[0],
        optionsJson: null,
        explanationKk: "«Білімнің жаңа шамы жанды» метафорасы жаңа ғимараттың ашылуына көркемдік жылу мен рухани мән береді.",
        explanationRu: "Метафора «білімнің жаңа шамы жанды» переводит факт открытия здания в образ духовного света и тепла.",
        isPublished: true,
        sortOrder: 1,
      },
      {
        textId: dombyraArt.textId,
        textVersionId: dombyraArt.versionId,
        genre: "artistic",
        exerciseType: "identify_function",
        promptKk: "«Шертілген әр перне — өткеннің бір белгісі, шертілген әр саз — бүгіннің тынысы» сөйлеміндегі қайталау қандай қызмет атқарады?",
        promptRu: "Какую функцию выполняет повтор в фразе «Шертілген әр перне — өткеннің бір белгісі, шертілген әр саз — бүгіннің тынысы»?",
        targetAnnotationId: dombyraArt.annotationIds[2],
        optionsJson: [
          {
            id: "a",
            labelKk: "Өткен мен бүгіннің сабақтастығын ырғақты параллелизм арқылы бекітеді",
            labelRu: "Закрепляет преемственность прошлого и настоящего через ритмический параллелизм",
            isCorrect: true,
            feedbackKk: "Дұрыс! Анафоралық қайталау екі дәуір арасындағы байланысты айқындайды.",
            feedbackRu: "Верно! Анафорический повтор выстраивает ритмическую связь между прошлым и настоящим.",
          },
          {
            id: "b",
            labelKk: "Күйдің тек техникалық орындалу ретін санамалайды",
            labelRu: "Перечисляет лишь техническую последовательность игры",
            isCorrect: false,
            feedbackKk: "Бұл жерде техникалық нұсқау емес, көркем-тарихи мағына басым.",
            feedbackRu: "Здесь важна не техническая инструкция, а художественно-историческая преемственность.",
          },
          {
            id: "c",
            labelKk: "Мәтіннің көлемін ұлғайту үшін ғана қолданылған",
            labelRu: "Используется лишь для увеличения объёма текста",
            isCorrect: false,
            feedbackKk: "Стилистикалық қайталау артық сөзділік емес, мағыналық екпін құралы.",
            feedbackRu: "Стилистический повтор служит смысловым акцентом, а не речевой избыточностью.",
          },
        ],
        explanationKk: "Анафора («Шертілген әр...») күйдің тарихи жады мен бүгінгі тынысын бір ырғаққа біріктіреді.",
        explanationRu: "Анафора объединяет историческую память кюя и его живое звучание сегодня в единый ритм.",
        isPublished: true,
        sortOrder: 2,
      },
      {
        textId: libPub.textId,
        textVersionId: libPub.versionId,
        genre: "publicistic",
        exerciseType: "choose_edition",
        promptKk: "Ауылдағы кітапхананың ашылуы туралы қысқа ақпараттық жаңалық (лит-ақпарат) үшін қай тұжырым орындырақ?",
        promptRu: "Какая формулировка уместнее для краткой новостной заметки об открытии сельской библиотеки?",
        targetAnnotationId: libPub.annotationIds[0],
        optionsJson: [
          {
            id: "a",
            labelKk: "«Ақсу ауылында заманауи оқу залы бар жаңа кітапхана ашылды.»",
            labelRu: "«Ақсу ауылында заманауи оқу залы бар жаңа кітапхана ашылды.» (нейтральная фактологическая подача)",
            isCorrect: true,
            feedbackKk: "Дұрыс! Ақпараттық жаңалықта бірінші кезекте нақты дерек пен бейтарап үн маңызды.",
            feedbackRu: "Верно! В новостной заметке на первом месте точный факт и нейтральный тон.",
          },
          {
            id: "b",
            labelKk: "«Ауылда білімнің жаңа шамы жанды, сөрелерде сырлас кітаптар оянды!»",
            labelRu: "«Ауылда білімнің жаңа шамы жанды, сөрелерде сырлас кітаптар оянды!» (образная подача)",
            isCorrect: false,
            feedbackKk: "Бұл нұсқа авторлық бағанға немесе очеркке жарасады, ал қысқа жаңалыққа тым бейнелі.",
            feedbackRu: "Такая формулировка подходит для авторской колонки или очерка, но избыточна для краткой новости.",
          },
        ],
        explanationKk: "Журналистикада бейнелі метафора авторлық бағанда әсерлі болса, ресми жаңалықта нақты фактологиялық сөйлем таңдалады.",
        explanationRu: "В журналистике образная метафора работает в колонке, тогда как новостная заметка требует фактологической точности.",
        isPublished: true,
        sortOrder: 3,
      },
      {
        textId: cityPub.textId,
        textVersionId: cityPub.versionId,
        genre: "publicistic",
        exerciseType: "find_fragment",
        promptKk: "«Қала ағаштары» мақаласынан оқырманның азаматтық жауапкершілігіне бағытталған риторикалық сұрақты басып белгілеңіз.",
        promptRu: "Нажмите в статье «Қала ағаштары» на риторический вопрос, обращённый к гражданской ответственности читателя.",
        targetAnnotationId: cityPub.annotationIds[1],
        optionsJson: null,
        explanationKk: "Риторикалық сұрақ экологиялық мәселені жай статистикадан ортақ жауапкершілік деңгейіне шығарады.",
        explanationRu: "Риторический вопрос переводит экологическую тему из сухой констатации в план личной ответственности.",
        isPublished: true,
        sortOrder: 4,
      },
      {
        textId: libEdu.textId,
        textVersionId: libEdu.versionId,
        genre: "educational",
        exerciseType: "choose_edition",
        promptKk: "7-сынып оқушыларына бейнелі сөз бен бейтарап сөйлемнің айырмасын түсіндіру үшін қай оқу үзіндісі тиімдірек?",
        promptRu: "Какой учебный вариант лучше подходит для объяснения разницы между нейтральной и образной речью школьникам?",
        targetAnnotationId: libEdu.annotationIds[0],
        optionsJson: [
          {
            id: "a",
            labelKk: "Екі нұсқаны қатар көрсету: «Ауылда жаңа кітапхана ашылды» және «Ауылда білімнің жаңа шамы жанды».",
            labelRu: "Сопоставить оба варианта рядом: «Ауылда жаңа кітапхана ашылды» и «Ауылда білімнің жаңа шамы жанды».",
            isCorrect: true,
            feedbackKk: "Дұрыс! Салыстырмалы жұп оқушыға метафораның мағыналық өзгерісін бірден байқатады.",
            feedbackRu: "Верно! Параллельное сопоставление сразу делает наглядным смысловой и эмоциональный сдвиг.",
          },
          {
            id: "b",
            labelKk: "Тек «метафора — ауыспалы мағына» деген анықтаманы мысалсыз беру.",
            labelRu: "Дать только абстрактное определение «метафора — переносное значение» без примеров.",
            isCorrect: false,
            feedbackKk: "Мысалсыз анықтама тәсілдің нақты мәтіндегі қызметін ашпайды.",
            feedbackRu: "Определение без контекстного примера не показывает, как приём работает в живом тексте.",
          },
        ],
        explanationKk: "Педагогикалық контексте бейнелілік түсініктілікпен үйлесуі керек: салыстырмалы жұп бұл міндетті ең айқын шешеді.",
        explanationRu: "В педагогическом контексте выразительность должна поддерживать понятность — сопоставительная пара решает это лучше всего.",
        isPublished: true,
        sortOrder: 5,
      },
      {
        textId: metaEdu.textId,
        textVersionId: metaEdu.versionId,
        genre: "educational",
        exerciseType: "identify_function",
        promptKk: "«Уақыт — жүйрік ат» үлгісі неліктен теңеу емес, метафора болып саналады?",
        promptRu: "Почему пример «Уақыт — жүйрік ат» относится к метафоре, а не к сравнению?",
        targetAnnotationId: metaEdu.annotationIds[0],
        optionsJson: [
          {
            id: "a",
            labelKk: "Салыстыру көрсеткішінсіз («-дай/-дей», «сияқты») бір ұғымның белгісі екіншісіне тікелей көшкен",
            labelRu: "Признак одного понятия перенесён на другое напрямую, без показателей сравнения («-дай/-дей», «сияқты»)",
            isCorrect: true,
            feedbackKk: "Дұрыс! Тікелей ауыстыру метафораның басты белгісі.",
            feedbackRu: "Верно! Прямой перенос без сравнительного союза — ключевой признак метафоры.",
          },
          {
            id: "b",
            labelKk: "Сөйлемнің соңында сұрақ белгісі жоқ",
            labelRu: "В конце предложения нет вопросительного знака",
            isCorrect: false,
            feedbackKk: "Сұрақ белгісі риторикалық сұраққа тән, метафора мен теңеуді ажыратпайды.",
            feedbackRu: "Вопросительный знак относится к риторическому вопросу, а не к различию метафоры и сравнения.",
          },
        ],
        explanationKk: "Метафорада салыстыру құралы жасырын қалады да, екі ұғым тікелей теңестіріледі.",
        explanationRu: "В метафоре сравнительная связка опущена, поэтому два понятия отождествляются напрямую.",
        isPublished: true,
        sortOrder: 6,
      },
      {
        textId: repEdu.textId,
        textVersionId: repEdu.versionId,
        genre: "educational",
        exerciseType: "open_response",
        promptKk: "«Ауылда жаңа кітапхана ашылды» сөйлемін мектеп оқушыларына арналған таныстырылым үшін қайталау немесе метафора қосып қайта жазыңыз және таңдауыңызды 1–2 сөйлеммен түсіндіріңіз.",
        promptRu: "Перепишите фразу «Ауылда жаңа кітапхана ашылды» для школьной презентации, добавив метафору или повтор, и поясните свой выбор в 1–2 предложениях.",
        targetAnnotationId: null,
        optionsJson: null,
        modelAnswerKk:
          "Үлгі нұсқа: «Ауылда білімнің жаңа шамы жанды: жаңа кітапхана — ізденіс орны, жаңа кітапхана — ортақ оқу кеңістігі». Түсіндірме: метафора оқиғаға жылы реңк береді, ал қайталау оқушылар үшін кітапхананың нақты пайдасын есте сақтауға көмектеседі.",
        modelAnswerRu:
          "Методический образец: «Ауылда білімнің жаңа шамы жанды: жаңа кітапхана — ізденіс орны, жаңа кітапхана — ортақ оқу кеңістігі». Пояснение: метафора задаёт тёплый образ, а повтор фиксирует практическую ценность библиотеки для учеников.",
        explanationKk: "Еркін жауапқа автоматты балл қойылмайды: өз нұсқаңызды әдістемелік үлгімен салыстырыңыз немесе оқытушымен талқылаңыз.",
        explanationRu: "Свободному ответу не присваивается автоматический балл: сопоставьте свой вариант с методическим образцом или обсудите с преподавателем.",
        isPublished: true,
        sortOrder: 7,
      },
    ]);
  }

  const existingLab = await db.select().from(labScenarios).limit(1);
  if (existingLab.length === 0) {
    const libArt = textIdBySlug.get("auyldagy-bilim-shamy");
    const cityPub = textIdBySlug.get("qala-agashy-men-taza-aua");

    await db.insert(labScenarios).values([
      {
        slug: "library-opening-lab",
        textId: libArt?.textId ?? null,
        titleKk: "Ауылдағы кітапхананың ашылуы",
        titleRu: "Открытие библиотеки в ауле",
        contextNoteKk:
          "Бір хабарламаны төрт редакцияда салыстырыңыз: бастапқы бейтарап нұсқа (00), метафора (10), қайталау (01) және қос тәсіл (11). Бұл — оқу салыстыруы, зерттеу жауаптарына жазылмайды.",
        contextNoteRu:
          "Сравните одно сообщение в четырёх редакциях: нейтральной (00), с метафорой (10), с повтором (01) и с обоими приёмами (11). Это учебное сравнение, оно не записывается в исследовательские ответы.",
        genre: "publicistic",
        variant00Kk:
          "Ауылда жаңа кітапхана ашылды. Онда оқушылар мен тұрғындарға арналған оқу залы және жаңа кітаптар қоры бар. Бұл орын күнделікті ізденіс пен демалысқа арналған.",
        variant10Kk:
          "Ауылда білімнің жаңа шамы жанды. Онда оқушылар мен тұрғындарға арналған оқу залы және жаңа кітаптар қоры бар. Бұл орын күнделікті ізденіс пен рухани өсуге жол ашады.",
        variant01Kk:
          "Ауылда жаңа кітапхана ашылды. Жаңа кітапхана — оқушылар ізденетін орта, жаңа кітапхана — тұрғындар бас қосатын кеңістік. Бұл орын күнделікті ізденіс пен демалысқа арналған.",
        variant11Kk:
          "Ауылда білімнің жаңа шамы жанды. Жаңа кітапхана — оқушылар ізденетін орта, жаңа кітапхана — тұрғындар бас қосатын кеңістік. Бұл орын күнделікті ізденіс пен рухани өсуге жол ашады.",
        diffNotesJson: {
          "00": {
            summaryKk: "Бастапқы бейтарап редакция: нақты деректі артық бояусыз жеткізеді.",
            summaryRu: "Исходная нейтральная редакция: передаёт факт без образного усиления.",
            changesKk: ["Фактологиялық хабарлама, жоғары анықтық, төмен эмоционалдық реңк."],
            changesRu: ["Фактологическое сообщение, высокая ясность, нейтральный эмоциональный фон."],
          },
          "10": {
            summaryKk: "Метафора қосылған нұсқа: кітапхананың ашылуы «білімнің жаңа шамы» бейнесімен берілген.",
            summaryRu: "Редакция с метафорой: открытие библиотеки переосмыслено через образ «нового светильника знаний».",
            changesKk: [
              "«Жаңа кітапхана ашылды» → «білімнің жаңа шамы жанды» ауысуы оқиғаға рухани мән үстейді.",
              "Деректік мазмұн мен сөйлем көлемі сақталған.",
            ],
            changesRu: [
              "Замена «жаңа кітапхана ашылды» на «білімнің жаңа шамы жанды» усиливает образность и теплоту.",
              "Фактическая основа и сопоставимая длина текста сохранены.",
            ],
          },
          "01": {
            summaryKk: "Қайталау қосылған нұсқа: «Жаңа кітапхана — ...» анафорасы арқылы ырғақ пен құрылымдық екпін жасалған.",
            summaryRu: "Редакция с повтором: анафора «Жаңа кітапхана — ...» создаёт ритм и структурный акцент.",
            changesKk: [
              "Қос мүшелі қайталау кітапхананың екі негізгі аудиториясын (оқушылар мен тұрғындар) бөліп көрсетеді.",
              "Бейнелі ауысу жоқ, бірақ сөйлем ырғағы айқындала түседі.",
            ],
            changesRu: [
              "Двойной повтор выделяет две ключевые аудитории (учеников и жителей).",
              "Образного переноса нет, но ритм и смысловая акцентуация усиливаются.",
            ],
          },
          "11": {
            summaryKk: "Қос тәсіл (метафора + қайталау): образды кіріспе ырғақты нақтылаумен толығады.",
            summaryRu: "Оба приёма (метафора + повтор): образное открытие дополняется ритмическим уточнением.",
            changesKk: [
              "Метафора алғашқы эмоционалдық әсерді тудырады, ал қайталау оны нақты әлеуметтік қызметпен бекітеді.",
              "Синергетикалық салыстыруда дәл осы үйлесімнің түсініктілікті сақтай отырып мәнерлілікті арттыруы зерттеледі.",
            ],
            changesRu: [
              "Метафора задаёт эмоциональный образ, а повтор закрепляет его через конкретные функции пространства.",
              "В исследовательском протоколе именно это сочетание проверяется на эффект взаимодействия по выразительности и понятности.",
            ],
          },
        },
        isPublished: true,
        sortOrder: 1,
      },
      {
        slug: "urban-parks-lab",
        textId: cityPub?.textId ?? null,
        titleKk: "Қала саябақтарын сақтау туралы үндеу",
        titleRu: "Обращение о сохранении городских парков",
        contextNoteKk:
          "Публицистикалық мәтінде метафора мен қайталаудың бірлескен әсерін бақылаңыз.",
        contextNoteRu:
          "Пронаблюдайте совместное действие метафоры и повтора в публицистическом тексте.",
        genre: "publicistic",
        variant00Kk:
          "Қаладағы саябақтар ауаны тазартады. Олар тұрғындардың демалуына және жазда салқын сақтауға көмектеседі. Сондықтан жасыл аймақтарды қорғау маңызды.",
        variant10Kk:
          "Қаладағы әрбір саябақ — мегаполистің өкпесі. Олар тұрғындардың демалуына және жазда салқын сақтауға көмектеседі. Сондықтан жасыл аймақтарды қорғау маңызды.",
        variant01Kk:
          "Қаладағы саябақтар ауаны тазартады. Саябақ — таза ауаның кепілі, саябақ — тұрғындардың тынығу орны. Сондықтан жасыл аймақтарды қорғау маңызды.",
        variant11Kk:
          "Қаладағы әрбір саябақ — мегаполистің өкпесі. Саябақ — таза ауаның кепілі, саябақ — тұрғындардың тынығу орны. Сондықтан жасыл аймақтарды қорғау маңызды.",
        diffNotesJson: {
          "00": {
            summaryKk: "Бейтарап ақпараттық баяндау.",
            summaryRu: "Нейтральное информационное изложение.",
            changesKk: ["Нақты себеп-салдарлы сөйлемдер, бейтарап үн."],
            changesRu: ["Чёткие причинно-следственные фразы, нейтральный тон."],
          },
          "10": {
            summaryKk: "«Мегаполистің өкпесі» метафорасы экологиялық маңыздылықты айқындайды.",
            summaryRu: "Метафора «лёгкие мегаполиса» подчёркивает экологическую значимость.",
            changesKk: ["Ауа тазарту фактісі тірі ағза образына ауысқан."],
            changesRu: ["Факт очистки воздуха переведён в образ живого органа."],
          },
          "01": {
            summaryKk: "«Саябақ — ...» қайталауы аргументті ырғақты түрде бекітеді.",
            summaryRu: "Повтор «Саябақ — ...» ритмически закрепляет аргумент.",
            changesKk: ["Екі параллель анықтама негізгі сөзге назар аудартады."],
            changesRu: ["Два параллельных определения удерживают фокус на ключевом слове."],
          },
          "11": {
            summaryKk: "Метафора мен қайталау бірге публицистикалық үндеуді күшейтеді.",
            summaryRu: "Сочетание метафоры и повтора усиливает публицистическое звучание.",
            changesKk: ["Образды тезис + ырғақты дәлелдеу."],
            changesRu: ["Образный тезис + ритмическая аргументация."],
          },
        },
        isPublished: true,
        sortOrder: 2,
      },
    ]);
  }

  const existingMethod = await db
    .select()
    .from(methodologyNotes)
    .where(eq(methodologyNotes.slug, "main"))
    .limit(1);

  if (existingMethod.length === 0) {
    await db.insert(methodologyNotes).values({
      slug: "main",
      operationalizationKk:
        "QazStyle Lab магистрлік тақырыптың жобалық операционализациясын жүзеге асырады: бір мағыналық негіздегі қазақ мәтінінде стилистикалық тәсілдерді басқарылатын түрде өзгерту (00 — бастапқы, 10 — метафора, 01 — қайталау, 11 — қос тәсіл), екі бірдей шкала бойынша (мәнерлілік және түсініктілік, 1–5) оқырман бағасын жинау, өзара әрекеттесу контрастын есептеу және кері байланысты тіркей отырып қайталама раундтар жүргізу.",
      operationalizationRu:
        "QazStyle Lab реализует проектную операционализацию темы магистерской работы: управляемое изменение стилистических приёмов на единой смысловой основе казахского текста (00 — исходная, 10 — метафора, 01 — повтор, 11 — оба приёма), сбор оценок читателей по двум одинаковым шкалам (выразительность и понятность, 1–5), расчёт контраста взаимодействия и проведение повторных раундов с фиксацией обратной связи.",
      hypothesesKk:
        "Жұмыс гипотезасы: метафора мен қайталауды бір мәтінде үйлестіре қолдану (11) кейбір жанрларда жеке тәсілдердің (10 және 01) қосындысынан өзгеше қабылдау әсерін беруі мүмкін. Өзара әрекеттесу контрасты: орташа(11) − орташа(10) − орташа(01) + орташа(00).",
      hypothesesRu:
        "Рабочая гипотеза: совместное применение метафоры и повтора (11) в определённых жанрах может давать эффект восприятия, отличный от простой суммы отдельных приёмов (10 и 01). Контраст взаимодействия рассчитывается как среднее(11) − среднее(10) − среднее(01) + среднее(00).",
      interpretationLimitsKk:
        "Түсіндіру шегі: платформадағы есептер сипаттамалық сипатта беріледі (нақты n, үлестірім, орташа мәндер және контраст). Демонстрациялық деректер магистрлік апробация ретінде қарастырылмайды. Статистикалық маңыздылық пен ғылыми қорытындыларды ғылыми жетекші бекітеді.",
      interpretationLimitsRu:
        "Границы интерпретации: сводки на платформе носят описательный характер (фактическое n, распределение оценок, средние значения и контраст). Демонстрационные данные никогда не выдаются за апробацию магистерской работы. Финальную научную трактовку и обоснование статистических выводов утверждает научный руководитель.",
      updatedById: owner.id,
    });
  }

  const demoSlug = "demo-library-opening-synergy";
  const existingDemo = await db
    .select()
    .from(experiments)
    .where(eq(experiments.slug, demoSlug))
    .limit(1);

  if (existingDemo.length === 0) {
    const libArt = textIdBySlug.get("auyldagy-bilim-shamy");
    const [demoExp] = await db
      .insert(experiments)
      .values({
        slug: demoSlug,
        titleKk: "Ауылдағы кітапхана ашылуы: метафора мен қайталаудың өзара әсері (Демо)",
        titleRu: "Открытие библиотеки в ауле: взаимодействие метафоры и повтора (Демо)",
        hypothesisKk:
          "Метафора мен ырғақты қайталауды бірге қолдану (11) түсініктілікті сақтай отырып, мәнерлілік бағасын жеке тәсілдерге қарағанда жоғарылатады.",
        hypothesisRu:
          "Сочетание метафоры и ритмического повтора (11) повышает оценку выразительности выше простой суммы эффектов при сохранении понятности.",
        genre: "publicistic",
        audienceKk: "ЖОО студенттері мен оқырмандар (демонстрациялық жиынтық)",
        audienceRu: "Студенты вузов и читатели (демонстрационный набор)",
        questionKk: "Төмендегі қазақша үзіндіні оқып, оның мәнерлілігі мен түсініктілігін 1-ден 5-ке дейін бағалаңыз.",
        questionRu: "Прочитайте казахский фрагмент ниже и оцените его выразительность и понятность от 1 до 5.",
        criteriaKk: "Мәнерлілік (1–5) және Түсініктілік (1–5); барлық 4 нұсқада фактілер мен көлем шамалас.",
        criteriaRu: "Выразительность (1–5) и Понятность (1–5); во всех 4 версиях сохранены факты и сопоставимая длина.",
        sourceTextVersionId: libArt?.versionId ?? null,
        ownerId: owner.id,
        isDemo: true,
      })
      .returning();

    const [demoRound] = await db
      .insert(experimentRounds)
      .values({
        experimentId: demoExp.id,
        roundNumber: 1,
        status: "closed",
        isDemo: true,
        inviteToken: "demo-round-library-v1",
        changeSummaryKk: "Бастапқы демонстрациялық раунд (нәтижелер интерфейсі мен CSV экспортын тексеру үшін).",
        changeSummaryRu: "Стартовый демонстрационный раунд (для проверки сводки результатов и экспорта CSV).",
        instructionKk:
          "Мәтінді мұқият оқып шығыңыз. Екі шкала бойынша өз әсеріңізді белгілеңіз. Жеке деректер жиналмайды.",
        instructionRu:
          "Внимательно прочитайте текст на казахском языке и отметьте свою оценку по двум шкалам. Персональные данные не собираются.",
        publishedAt: new Date("2026-10-10T09:00:00Z"),
        closedAt: new Date("2026-10-15T18:00:00Z"),
      })
      .returning();

    const variantDefs: Array<{
      code: VariantCode;
      hasMetaphor: boolean;
      hasRepetition: boolean;
      stimulusKk: string;
    }> = [
      {
        code: "00",
        hasMetaphor: false,
        hasRepetition: false,
        stimulusKk:
          "Ауылда жаңа кітапхана ашылды. Онда оқушылар мен тұрғындарға арналған оқу залы және жаңа кітаптар қоры бар. Бұл орын күнделікті ізденіс пен демалысқа арналған.",
      },
      {
        code: "10",
        hasMetaphor: true,
        hasRepetition: false,
        stimulusKk:
          "Ауылда білімнің жаңа шамы жанды. Онда оқушылар мен тұрғындарға арналған оқу залы және жаңа кітаптар қоры бар. Бұл орын күнделікті ізденіс пен рухани өсуге жол ашады.",
      },
      {
        code: "01",
        hasMetaphor: false,
        hasRepetition: true,
        stimulusKk:
          "Ауылда жаңа кітапхана ашылды. Жаңа кітапхана — оқушылар ізденетін орта, жаңа кітапхана — тұрғындар бас қосатын кеңістік. Бұл орын күнделікті ізденіс пен демалысқа арналған.",
      },
      {
        code: "11",
        hasMetaphor: true,
        hasRepetition: true,
        stimulusKk:
          "Ауылда білімнің жаңа шамы жанды. Жаңа кітапхана — оқушылар ізденетін орта, жаңа кітапхана — тұрғындар бас қосатын кеңістік. Бұл орын күнделікті ізденіс пен рухани өсуге жол ашады.",
      },
    ];

    const variantMap = new Map<VariantCode, string>();
    for (const v of variantDefs) {
      const [createdVar] = await db
        .insert(experimentVariants)
        .values({
          roundId: demoRound.id,
          code: v.code,
          hasMetaphor: v.hasMetaphor,
          hasRepetition: v.hasRepetition,
          stimulusKk: v.stimulusKk,
        })
        .returning();
      variantMap.set(v.code, createdVar.id);
    }

    const demoScoreSets: Record<VariantCode, Array<[number, number]>> = {
      "00": [
        [2, 5],
        [2, 5],
        [2, 4],
        [1, 5],
        [3, 4],
      ],
      "10": [
        [3, 5],
        [3, 4],
        [2, 4],
        [3, 5],
        [3, 4],
      ],
      "01": [
        [3, 5],
        [2, 4],
        [3, 4],
        [2, 5],
        [3, 4],
      ],
      "11": [
        [4, 5],
        [4, 4],
        [4, 4],
        [5, 5],
        [3, 4],
      ],
    };

    let idx = 0;
    for (let block = 0; block < 5; block++) {
      for (const code of ["00", "10", "01", "11"] as VariantCode[]) {
        const [expr, clar] = demoScoreSets[code][block];
        const variantId = variantMap.get(code)!;
        const [asgn] = await db
          .insert(experimentAssignments)
          .values({
            roundId: demoRound.id,
            variantId,
            sessionToken: `demo-session-${++idx}`,
            blockIndex: block,
            consentedAt: new Date("2026-10-11T10:00:00Z"),
          })
          .returning();

        await db.insert(experimentResponses).values({
          roundId: demoRound.id,
          variantId,
          assignmentId: asgn.id,
          expressivenessScore: expr,
          clarityScore: clar,
          isDemo: true,
          submittedAt: new Date(Date.UTC(2026, 9, 11, 10, idx * 3, 0)),
        });
      }
    }

    await db.insert(experimentAssignments).values([
      {
        roundId: demoRound.id,
        variantId: variantMap.get("00")!,
        sessionToken: "demo-dropoff-1",
        blockIndex: 5,
        consentedAt: new Date("2026-10-12T11:00:00Z"),
        exitedAt: new Date("2026-10-12T11:01:00Z"),
      },
      {
        roundId: demoRound.id,
        variantId: variantMap.get("10")!,
        sessionToken: "demo-dropoff-2",
        blockIndex: 5,
        consentedAt: new Date("2026-10-12T12:00:00Z"),
      },
    ]);
  }

  const draftSlug = "urban-parks-draft-study";
  const existingDraft = await db
    .select()
    .from(experiments)
    .where(eq(experiments.slug, draftSlug))
    .limit(1);

  if (existingDraft.length === 0) {
    const cityPub = textIdBySlug.get("qala-agashy-men-taza-aua");
    const [draftExp] = await db
      .insert(experiments)
      .values({
        slug: draftSlug,
        titleKk: "Қала саябақтары туралы үндеу: тәсілдер әсерін тексеру (Жоба)",
        titleRu: "Обращение о городских парках: проверка эффекта приёмов (Черновик)",
        hypothesisKk:
          "Экологиялық тақырыпта метафора мен қайталаудың үйлесуі оқырман назарын арттырады.",
        hypothesisRu:
          "В экологическом обращении сочетание метафоры и повтора усиливает воспринимаемую выразительность.",
        genre: "publicistic",
        audienceKk: "Қала тұрғындары мен студенттер",
        audienceRu: "Жители города и студенты",
        questionKk: "Үзіндінің мәнерлілігі мен түсініктілігін 1–5 шкаласы бойынша бағалаңыз.",
        questionRu: "Оцените выразительность и понятность фрагмента по шкале от 1 до 5.",
        criteriaKk: "Мәнерлілік (1–5) және Түсініктілік (1–5)",
        criteriaRu: "Выразительность (1–5) и Понятность (1–5)",
        sourceTextVersionId: cityPub?.versionId ?? null,
        ownerId: owner.id,
        isDemo: false,
      })
      .returning();

    const [draftRound] = await db
      .insert(experimentRounds)
      .values({
        experimentId: draftExp.id,
        roundNumber: 1,
        status: "draft",
        isDemo: false,
        instructionKk:
          "Төмендегі қысқа үзіндіні оқып, екі шкала бойынша өз бағаңызды қойыңыз.",
        instructionRu:
          "Прочитайте короткий фрагмент ниже и поставьте оценку по двум шкалам.",
      })
      .returning();

    await db.insert(experimentVariants).values([
      {
        roundId: draftRound.id,
        code: "00",
        hasMetaphor: false,
        hasRepetition: false,
        stimulusKk:
          "Қаладағы саябақтар ауаны тазартады. Олар тұрғындардың демалуына және жазда салқын сақтауға көмектеседі. Сондықтан жасыл аймақтарды қорғау маңызды.",
      },
      {
        roundId: draftRound.id,
        code: "10",
        hasMetaphor: true,
        hasRepetition: false,
        stimulusKk:
          "Қаладағы әрбір саябақ — мегаполистің өкпесі. Олар тұрғындардың демалуына және жазда салқын сақтауға көмектеседі. Сондықтан жасыл аймақтарды қорғау маңызды.",
      },
      {
        roundId: draftRound.id,
        code: "01",
        hasMetaphor: false,
        hasRepetition: true,
        stimulusKk:
          "Қаладағы саябақтар ауаны тазартады. Саябақ — таза ауаның кепілі, саябақ — тұрғындардың тынығу орны. Сондықтан жасыл аймақтарды қорғау маңызды.",
      },
      {
        roundId: draftRound.id,
        code: "11",
        hasMetaphor: true,
        hasRepetition: true,
        stimulusKk:
          "Қаладағы әрбір саябақ — мегаполистің өкпесі. Саябақ — таза ауаның кепілі, саябақ — тұрғындардың тынығу орны. Сондықтан жасыл аймақтарды қорғау маңызды.",
      },
    ]);
  }

  console.log("Seed completed: 15 texts, 7 exercises, 2 lab scenarios, 1 demo round, 1 draft experiment.");
  await closeDb();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
