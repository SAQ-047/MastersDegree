import crypto from "crypto";
import type { VariantCode } from "@/db/schema";

export const VARIANT_CODES: VariantCode[] = ["00", "10", "01", "11"];

export interface GroupScaleStats {
  code: VariantCode;
  n: number;
  mean: number | null;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface ScaleSummary {
  totalResponses: number;
  groups: Record<VariantCode, GroupScaleStats>;
  interactionContrast: number | null;
  hasSufficientData: boolean;
}

export interface RoundResponseSample {
  variantCode: VariantCode;
  expressivenessScore: number;
  clarityScore: number;
}

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeScaleSummary(
  responses: RoundResponseSample[],
  metric: "expressivenessScore" | "clarityScore"
): ScaleSummary {
  const buckets: Record<VariantCode, number[]> = {
    "00": [],
    "10": [],
    "01": [],
    "11": [],
  };

  for (const row of responses) {
    const score = row[metric];
    if (score >= 1 && score <= 5) {
      buckets[row.variantCode].push(score);
    }
  }

  const groups = {} as Record<VariantCode, GroupScaleStats>;
  let allPresent = true;

  for (const code of VARIANT_CODES) {
    const scores = buckets[code];
    const dist: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    for (const s of scores) {
      const clamped = s as 1 | 2 | 3 | 4 | 5;
      dist[clamped] += 1;
      sum += s;
    }
    if (scores.length === 0) {
      allPresent = false;
      groups[code] = {
        code,
        n: 0,
        mean: null,
        distribution: dist,
      };
    } else {
      groups[code] = {
        code,
        n: scores.length,
        mean: roundTo2(sum / scores.length),
        distribution: dist,
      };
    }
  }

  let interactionContrast: number | null = null;
  if (
    allPresent &&
    groups["11"].mean !== null &&
    groups["10"].mean !== null &&
    groups["01"].mean !== null &&
    groups["00"].mean !== null
  ) {
    const mean11 = buckets["11"].reduce((a, b) => a + b, 0) / buckets["11"].length;
    const mean10 = buckets["10"].reduce((a, b) => a + b, 0) / buckets["10"].length;
    const mean01 = buckets["01"].reduce((a, b) => a + b, 0) / buckets["01"].length;
    const mean00 = buckets["00"].reduce((a, b) => a + b, 0) / buckets["00"].length;
    interactionContrast = roundTo2(mean11 - mean10 - mean01 + mean00);
  }

  return {
    totalResponses: responses.length,
    groups,
    interactionContrast,
    hasSufficientData: allPresent,
  };
}

export function selectNextBlockOf4Code(
  existingAssignments: Array<{ code: VariantCode; blockIndex: number }>,
  rng: () => number = () => crypto.randomInt(0, 1_000_000) / 1_000_000
): { code: VariantCode; blockIndex: number } {
  const total = existingAssignments.length;
  const currentBlock = Math.floor(total / 4);
  const usedInBlock = new Set(
    existingAssignments.filter((a) => a.blockIndex === currentBlock).map((a) => a.code)
  );
  const available = VARIANT_CODES.filter((c) => !usedInBlock.has(c));

  if (available.length === 0) {
    const nextBlock = currentBlock + 1;
    const idx = Math.floor(rng() * VARIANT_CODES.length);
    return { code: VARIANT_CODES[idx], blockIndex: nextBlock };
  }

  const idx = Math.floor(rng() * available.length);
  return { code: available[idx], blockIndex: currentBlock };
}

export interface DiffToken {
  text: string;
  type: "equal" | "added" | "removed";
}

export function computeWordDiff(baseText: string, targetText: string): DiffToken[] {
  const tokenize = (s: string) => s.match(/\S+|\s+/g) ?? [];
  const a = tokenize(baseText);
  const b = tokenize(targetText);

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const tokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      tokens.push({ text: a[i], type: "equal" });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      tokens.push({ text: a[i], type: "removed" });
      i++;
    } else {
      tokens.push({ text: b[j], type: "added" });
      j++;
    }
  }
  while (i < m) {
    tokens.push({ text: a[i++], type: "removed" });
  }
  while (j < n) {
    tokens.push({ text: b[j++], type: "added" });
  }

  return tokens;
}

export interface CsvExportRow {
  roundId: string;
  roundNumber: number;
  isDemo: boolean;
  variantCode: VariantCode;
  hasMetaphor: boolean;
  hasRepetition: boolean;
  expressivenessScore: number;
  clarityScore: number;
  submittedAt: string;
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRoundCsv(rows: CsvExportRow[]): string {
  const header = [
    "round_id",
    "round_number",
    "data_origin",
    "is_demo",
    "variant_code",
    "has_metaphor",
    "has_repetition",
    "expressiveness_score",
    "clarity_score",
    "submitted_at",
  ].join(",");

  const lines = rows.map((row) =>
    [
      row.roundId,
      row.roundNumber,
      row.isDemo ? "demo" : "participant",
      row.isDemo ? "true" : "false",
      row.variantCode,
      row.hasMetaphor ? 1 : 0,
      row.hasRepetition ? 1 : 0,
      row.expressivenessScore,
      row.clarityScore,
      row.submittedAt,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return "\uFEFF" + [header, ...lines].join("\r\n") + "\r\n";
}
