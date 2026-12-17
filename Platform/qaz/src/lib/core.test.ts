import { describe, expect, it } from "vitest";
import {
  buildRoundCsv,
  computeScaleSummary,
  selectNextBlockOf4Code,
  type RoundResponseSample,
} from "./research";
import {
  checkAnnotationsAgainstBody,
  findQuoteOffset,
  validateAnnotationRange,
} from "./annotations";
import {
  canAccessExperiment,
  canEditExperiment,
  canEditTexts,
  canManageResearch,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type SessionUser,
} from "./auth";

describe("Research interaction contrast and empty groups", () => {
  it("computes interaction contrast +0.5 on reference values 2.0 / 2.8 / 2.5 / 3.8", () => {
    const samples: RoundResponseSample[] = [
      ...[2, 2, 2, 2, 2].map((s) => ({ variantCode: "00" as const, expressivenessScore: s, clarityScore: 4 })),
      ...[3, 3, 3, 3, 2].map((s) => ({ variantCode: "10" as const, expressivenessScore: s, clarityScore: 4 })),
      ...[2, 3, 2, 3].map((s) => ({ variantCode: "01" as const, expressivenessScore: s, clarityScore: 4 })),
      ...[4, 4, 4, 4, 3].map((s) => ({ variantCode: "11" as const, expressivenessScore: s, clarityScore: 4 })),
    ];

    const summary = computeScaleSummary(samples, "expressivenessScore");
    expect(summary.hasSufficientData).toBe(true);
    expect(summary.groups["00"].mean).toBe(2);
    expect(summary.groups["10"].mean).toBe(2.8);
    expect(summary.groups["01"].mean).toBe(2.5);
    expect(summary.groups["11"].mean).toBe(3.8);
    expect(summary.interactionContrast).toBe(0.5);
  });

  it("returns insufficient data (null contrast) when any group is empty", () => {
    const samples: RoundResponseSample[] = [
      { variantCode: "00", expressivenessScore: 2, clarityScore: 4 },
      { variantCode: "10", expressivenessScore: 3, clarityScore: 4 },
      { variantCode: "11", expressivenessScore: 4, clarityScore: 4 },
    ];

    const summary = computeScaleSummary(samples, "expressivenessScore");
    expect(summary.hasSufficientData).toBe(false);
    expect(summary.groups["01"].n).toBe(0);
    expect(summary.groups["01"].mean).toBeNull();
    expect(summary.interactionContrast).toBeNull();
  });

  it("balances block-of-4 assignments across 8 consecutive participants", () => {
    const assigned: Array<{ code: "00" | "10" | "01" | "11"; blockIndex: number }> = [];
    for (let i = 0; i < 8; i++) {
      const pick = selectNextBlockOf4Code(assigned, () => 0.37);
      assigned.push(pick);
    }

    const block0 = assigned.filter((a) => a.blockIndex === 0).map((a) => a.code).sort();
    const block1 = assigned.filter((a) => a.blockIndex === 1).map((a) => a.code).sort();
    expect(block0).toEqual(["00", "01", "10", "11"]);
    expect(block1).toEqual(["00", "01", "10", "11"]);
  });

  it("exports UTF-8 CSV with demo flag and no PII columns", () => {
    const csv = buildRoundCsv([
      {
        roundId: "r-1",
        roundNumber: 1,
        isDemo: true,
        variantCode: "11",
        hasMetaphor: true,
        hasRepetition: true,
        expressivenessScore: 4,
        clarityScore: 5,
        submittedAt: "2026-10-11T10:00:00.000Z",
      },
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("data_origin,is_demo");
    expect(csv).toContain("demo,true,11,1,1,4,5");
    expect(csv).not.toContain("email");
    expect(csv).not.toContain("phone");
  });
});

describe("Annotation offset validation with Kazakh Cyrillic", () => {
  const sampleKk =
    "Әбдірахман өңірдегі кітапханаға кірді. Ғылым мен білімнің жаңа шамы жанды. Жаңа шамы жанды!";

  it("validates exact UTF-16 ranges and repeated phrase occurrences", () => {
    const first = findQuoteOffset(sampleKk, "шамы жанды", 0);
    const second = findQuoteOffset(sampleKk, "шамы жанды", 1);
    expect(first.startOffset).toBeLessThan(second.startOffset);
    expect(
      validateAnnotationRange(sampleKk, { ...first, quote: "шамы жанды" }).valid
    ).toBe(true);
    expect(
      validateAnnotationRange(sampleKk, { ...second, quote: "шамы жанды" }).valid
    ).toBe(true);
  });

  it("detects stale and relocatable annotations after text edit", () => {
    const orig = findQuoteOffset(sampleKk, "Әбдірахман өңірдегі", 0);
    const edited = "Кешке " + sampleKk;
    const checks = checkAnnotationsAgainstBody(edited, [
      { id: "a1", ...orig, quote: "Әбдірахман өңірдегі" },
    ]);
    expect(checks[0].status).toBe("relocatable");
    expect(checks[0].suggestedStartOffset).toBe(orig.startOffset + 6);
  });
});

describe("Authentication and RBAC access control", () => {
  process.env.SESSION_SECRET = "test_secret_key_for_unit_tests_123456";

  it("hashes and verifies passwords and signs/verifies session tokens", () => {
    const hash = hashPassword("QazStyle2026!");
    expect(verifyPassword("QazStyle2026!", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);

    const token = signSessionToken("user-1", "researcher");
    const parsed = verifySessionToken(token);
    expect(parsed?.uid).toBe("user-1");
    expect(parsed?.role).toBe("researcher");
    expect(verifySessionToken(token + "tampered")).toBeNull();
  });

  it("enforces role boundaries between teacher, researcher, and ownership", () => {
    const teacher: SessionUser = { id: "t1", email: "t@kz", displayName: "T", role: "teacher" };
    const researcherA: SessionUser = { id: "r1", email: "r1@kz", displayName: "R1", role: "researcher" };
    const researcherB: SessionUser = { id: "r2", email: "r2@kz", displayName: "R2", role: "researcher" };

    expect(canEditTexts(teacher)).toBe(true);
    expect(canEditTexts(researcherA)).toBe(false);
    expect(canManageResearch(researcherA)).toBe(true);
    expect(canManageResearch(teacher)).toBe(false);

    expect(canEditExperiment(researcherA, "r1")).toBe(true);
    expect(canEditExperiment(researcherB, "r1")).toBe(false);
    expect(canAccessExperiment(researcherB, "r1", false)).toBe(false);
    expect(canAccessExperiment(researcherB, "r1", true)).toBe(true);
  });
});
