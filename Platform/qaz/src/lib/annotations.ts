import type { DeviceType } from "@/db/schema";

export function normalizeTextForOffsets(text: string): string {
  return text.replace(/\r\n/g, "\n");
}

export interface AnnotationRangeInput {
  startOffset: number;
  endOffset: number;
  quote: string;
}

export interface RangeValidationResult {
  valid: boolean;
  error?: string;
}

export function validateAnnotationRange(
  body: string,
  input: AnnotationRangeInput
): RangeValidationResult {
  const normalized = normalizeTextForOffsets(body);
  const { startOffset, endOffset, quote } = input;

  if (!Number.isInteger(startOffset) || !Number.isInteger(endOffset)) {
    return { valid: false, error: "Offsets must be integers." };
  }
  if (startOffset < 0 || endOffset <= startOffset || endOffset > normalized.length) {
    return { valid: false, error: "Offset range is out of text bounds." };
  }
  if (!quote || quote.trim().length === 0) {
    return { valid: false, error: "Annotated quote must not be empty." };
  }
  const actualSlice = normalized.slice(startOffset, endOffset);
  if (actualSlice !== quote) {
    return {
      valid: false,
      error: `Quote mismatch at [${startOffset}, ${endOffset}]: expected "${quote}", found "${actualSlice}".`,
    };
  }
  return { valid: true };
}

export interface AnnotationItem {
  id: string;
  startOffset: number;
  endOffset: number;
  quote: string;
  deviceType: DeviceType;
  explanationKk: string;
  explanationRu: string;
  isDisputed: boolean;
  disputeNoteKk: string | null;
  disputeNoteRu: string | null;
}

export interface StaleAnnotationCheck {
  id: string;
  quote: string;
  status: "valid" | "relocatable" | "stale";
  suggestedStartOffset?: number;
  suggestedEndOffset?: number;
}

export function checkAnnotationsAgainstBody(
  body: string,
  items: Pick<AnnotationItem, "id" | "startOffset" | "endOffset" | "quote">[]
): StaleAnnotationCheck[] {
  const normalized = normalizeTextForOffsets(body);

  return items.map((item) => {
    const check = validateAnnotationRange(normalized, item);
    if (check.valid) {
      return { id: item.id, quote: item.quote, status: "valid" };
    }

    const firstIdx = normalized.indexOf(item.quote);
    if (firstIdx !== -1 && normalized.indexOf(item.quote, firstIdx + 1) === -1) {
      return {
        id: item.id,
        quote: item.quote,
        status: "relocatable",
        suggestedStartOffset: firstIdx,
        suggestedEndOffset: firstIdx + item.quote.length,
      };
    }

    return { id: item.id, quote: item.quote, status: "stale" };
  });
}

export interface ParagraphBlock {
  index: number;
  text: string;
  startOffset: number;
  endOffset: number;
}

export function splitBodyIntoParagraphs(body: string): ParagraphBlock[] {
  const normalized = normalizeTextForOffsets(body);
  const blocks: ParagraphBlock[] = [];
  let cursor = 0;
  let paragraphNumber = 1;

  const rawParts = normalized.split("\n\n");
  for (let i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];
    const startOffset = cursor;
    const endOffset = startOffset + part.length;
    if (part.trim().length > 0) {
      blocks.push({
        index: paragraphNumber++,
        text: part,
        startOffset,
        endOffset,
      });
    }
    cursor = endOffset + 2;
  }

  return blocks;
}

export interface TextSegment {
  text: string;
  annotation?: AnnotationItem;
}

export function segmentParagraph(
  paragraph: ParagraphBlock,
  allAnnotations: AnnotationItem[]
): TextSegment[] {
  const relevant = allAnnotations
    .filter(
      (ann) =>
        ann.startOffset >= paragraph.startOffset && ann.endOffset <= paragraph.endOffset
    )
    .sort((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset);

  const segments: TextSegment[] = [];
  let localCursor = 0;

  for (const ann of relevant) {
    const relStart = ann.startOffset - paragraph.startOffset;
    const relEnd = ann.endOffset - paragraph.startOffset;

    if (relStart < localCursor) {
      continue;
    }

    if (relStart > localCursor) {
      segments.push({ text: paragraph.text.slice(localCursor, relStart) });
    }

    segments.push({
      text: paragraph.text.slice(relStart, relEnd),
      annotation: ann,
    });
    localCursor = relEnd;
  }

  if (localCursor < paragraph.text.length) {
    segments.push({ text: paragraph.text.slice(localCursor) });
  }

  return segments;
}

export function findQuoteOffset(
  body: string,
  quote: string,
  occurrenceIndex = 0
): { startOffset: number; endOffset: number } {
  const normalized = normalizeTextForOffsets(body);
  let fromIndex = 0;
  for (let i = 0; i <= occurrenceIndex; i++) {
    const idx = normalized.indexOf(quote, fromIndex);
    if (idx === -1) {
      throw new Error(`Quote "${quote}" (occurrence ${occurrenceIndex}) not found in body.`);
    }
    if (i === occurrenceIndex) {
      return { startOffset: idx, endOffset: idx + quote.length };
    }
    fromIndex = idx + 1;
  }
  throw new Error(`Quote "${quote}" not found.`);
}
