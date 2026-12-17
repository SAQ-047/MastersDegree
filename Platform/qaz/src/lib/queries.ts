import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  texts,
  textVersions,
  annotations,
  exercises,
  labScenarios,
  methodologyNotes,
  type DeviceType,
  type Genre,
  type ReviewStatus,
} from "@/db/schema";
import type { AnnotationItem } from "./annotations";

export interface PublicTextSummary {
  id: string;
  slug: string;
  genre: Genre;
  themeKey: string | null;
  isLearningExample: boolean;
  sourceTitle: string;
  sourceAuthor: string | null;
  sourceBasis: string | null;
  reviewStatus: ReviewStatus;
  versionId: string;
  versionNumber: number;
  titleKk: string;
  titleRu: string | null;
  summaryKk: string;
  summaryRu: string;
  excerptKk: string;
  devices: DeviceType[];
  annotationCount: number;
}

export interface PublicTextDetail extends PublicTextSummary {
  bodyKk: string;
  annotations: AnnotationItem[];
  exerciseCount: number;
}

export function normalizeKazakhSearch(value: string): string {
  return value.trim().toLocaleLowerCase("kk-KZ");
}

export async function listPublishedTexts(filters?: {
  q?: string;
  genre?: Genre;
  device?: DeviceType;
  theme?: string;
}): Promise<PublicTextSummary[]> {
  const db = getDb();

  const textRows = await db
    .select()
    .from(texts)
    .where(eq(texts.status, "published"))
    .orderBy(asc(texts.createdAt));

  if (textRows.length === 0) return [];

  const versionIds = textRows
    .map((t) => t.currentVersionId)
    .filter((id): id is string => Boolean(id));

  if (versionIds.length === 0) return [];

  const versionRows = await db
    .select()
    .from(textVersions)
    .where(inArray(textVersions.id, versionIds));
  const versionMap = new Map(versionRows.map((v) => [v.id, v]));

  const annRows = await db
    .select()
    .from(annotations)
    .where(inArray(annotations.textVersionId, versionIds));

  const devicesByVersion = new Map<string, Set<DeviceType>>();
  const countByVersion = new Map<string, number>();
  for (const a of annRows) {
    if (!devicesByVersion.has(a.textVersionId)) {
      devicesByVersion.set(a.textVersionId, new Set());
    }
    devicesByVersion.get(a.textVersionId)!.add(a.deviceType);
    countByVersion.set(a.textVersionId, (countByVersion.get(a.textVersionId) ?? 0) + 1);
  }

  const queryNorm = filters?.q ? normalizeKazakhSearch(filters.q) : "";

  const results: PublicTextSummary[] = [];

  for (const row of textRows) {
    if (!row.currentVersionId) continue;
    const ver = versionMap.get(row.currentVersionId);
    if (!ver || !ver.isPublished) continue;

    if (filters?.genre && row.genre !== filters.genre) continue;
    if (filters?.theme && row.themeKey !== filters.theme) continue;

    const deviceList = Array.from(devicesByVersion.get(ver.id) ?? []);
    if (filters?.device && !deviceList.includes(filters.device)) continue;

    if (queryNorm) {
      const haystack = normalizeKazakhSearch(
        `${ver.titleKk} ${ver.titleRu ?? ""} ${ver.summaryKk} ${ver.summaryRu} ${ver.bodyKk}`
      );
      if (!haystack.includes(queryNorm)) continue;
    }

    const firstParagraph = ver.bodyKk.split("\n\n")[0] ?? ver.bodyKk;
    const excerptKk =
      firstParagraph.length > 170 ? `${firstParagraph.slice(0, 167)}…` : firstParagraph;

    results.push({
      id: row.id,
      slug: row.slug,
      genre: row.genre,
      themeKey: row.themeKey,
      isLearningExample: row.isLearningExample,
      sourceTitle: row.sourceTitle,
      sourceAuthor: row.sourceAuthor,
      sourceBasis: row.sourceBasis,
      reviewStatus: row.reviewStatus,
      versionId: ver.id,
      versionNumber: ver.versionNumber,
      titleKk: ver.titleKk,
      titleRu: ver.titleRu,
      summaryKk: ver.summaryKk,
      summaryRu: ver.summaryRu,
      excerptKk,
      devices: deviceList,
      annotationCount: countByVersion.get(ver.id) ?? 0,
    });
  }

  return results;
}

export async function getPublishedTextBySlug(slug: string): Promise<PublicTextDetail | null> {
  const db = getDb();

  const [row] = await db
    .select()
    .from(texts)
    .where(and(eq(texts.slug, slug), eq(texts.status, "published")))
    .limit(1);

  if (!row || !row.currentVersionId) return null;

  const [ver] = await db
    .select()
    .from(textVersions)
    .where(eq(textVersions.id, row.currentVersionId))
    .limit(1);

  if (!ver || !ver.isPublished) return null;

  const annRows = await db
    .select()
    .from(annotations)
    .where(eq(annotations.textVersionId, ver.id))
    .orderBy(asc(annotations.startOffset));

  const exRows = await db
    .select({ id: exercises.id })
    .from(exercises)
    .where(and(eq(exercises.textId, row.id), eq(exercises.isPublished, true)));

  const deviceList = Array.from(new Set(annRows.map((a) => a.deviceType)));

  return {
    id: row.id,
    slug: row.slug,
    genre: row.genre,
    themeKey: row.themeKey,
    isLearningExample: row.isLearningExample,
    sourceTitle: row.sourceTitle,
    sourceAuthor: row.sourceAuthor,
    sourceBasis: row.sourceBasis,
    reviewStatus: row.reviewStatus,
    versionId: ver.id,
    versionNumber: ver.versionNumber,
    titleKk: ver.titleKk,
    titleRu: ver.titleRu,
    summaryKk: ver.summaryKk,
    summaryRu: ver.summaryRu,
    excerptKk: ver.bodyKk.slice(0, 170),
    bodyKk: ver.bodyKk,
    devices: deviceList,
    annotationCount: annRows.length,
    annotations: annRows.map((a) => ({
      id: a.id,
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
    exerciseCount: exRows.length,
  };
}

export async function listPublishedLabScenarios() {
  const db = getDb();
  return db
    .select()
    .from(labScenarios)
    .where(eq(labScenarios.isPublished, true))
    .orderBy(asc(labScenarios.sortOrder));
}

export async function listPublishedExercises() {
  const db = getDb();
  const rows = await db
    .select()
    .from(exercises)
    .where(eq(exercises.isPublished, true))
    .orderBy(asc(exercises.sortOrder));

  if (rows.length === 0) return [];

  const textIds = Array.from(new Set(rows.map((r) => r.textId)));
  const versionIds = Array.from(new Set(rows.map((r) => r.textVersionId)));

  const textRows = await db.select().from(texts).where(inArray(texts.id, textIds));
  const versionRows = await db
    .select()
    .from(textVersions)
    .where(inArray(textVersions.id, versionIds));
  const annRows = await db
    .select()
    .from(annotations)
    .where(inArray(annotations.textVersionId, versionIds))
    .orderBy(asc(annotations.startOffset));

  const textMap = new Map(textRows.map((t) => [t.id, t]));
  const verMap = new Map(versionRows.map((v) => [v.id, v]));
  const annsByVer = new Map<string, AnnotationItem[]>();
  for (const a of annRows) {
    if (!annsByVer.has(a.textVersionId)) annsByVer.set(a.textVersionId, []);
    annsByVer.get(a.textVersionId)!.push({
      id: a.id,
      startOffset: a.startOffset,
      endOffset: a.endOffset,
      quote: a.quote,
      deviceType: a.deviceType,
      explanationKk: a.explanationKk,
      explanationRu: a.explanationRu,
      isDisputed: a.isDisputed,
      disputeNoteKk: a.disputeNoteKk,
      disputeNoteRu: a.disputeNoteRu,
    });
  }

  return rows
    .map((ex) => {
      const txt = textMap.get(ex.textId);
      const ver = verMap.get(ex.textVersionId);
      if (!txt || !ver || txt.status !== "published") return null;
      return {
        ...ex,
        textSlug: txt.slug,
        textTitleKk: ver.titleKk,
        textTitleRu: ver.titleRu,
        textBodyKk: ver.bodyKk,
        annotations: annsByVer.get(ver.id) ?? [],
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

export async function getMethodologyNote() {
  const db = getDb();
  const rows = await db
    .select()
    .from(methodologyNotes)
    .where(eq(methodologyNotes.slug, "main"))
    .orderBy(desc(methodologyNotes.updatedAt))
    .limit(1);
  return rows[0] ?? null;
}
