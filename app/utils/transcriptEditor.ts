import type {
  TranscriptContent,
  TranscriptParagraph,
  TranscriptSentence,
  TranscriptUnit,
} from "~/types/transcript";
import { hasTimestampIssue } from "~/utils/timestampRisk";
import { listSentences, orderSentences, sentenceKey } from "~/utils/transcriptOrder";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTime(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/** Rounds to the 10 ms precision of the editor. */
export function roundTime(seconds: number): number {
  return Math.round(seconds * 100) / 100;
}

/** Length of a sentence in seconds; null when a timestamp is missing or they are reversed. */
export function sentenceDuration({ start, end }: TranscriptSentence): number | null {
  return isTime(start) && isTime(end) && end >= start ? roundTime(end - start) : null;
}

/**
 * Checks an edited sentence.
 * @returns What must be fixed before saving, or null when it is valid
 */
export function sentenceProblem(sentence: TranscriptSentence): string | null {
  if (!sentence.text.trim()) return "The sentence cannot be empty.";
  if (!isTime(sentence.start) || !isTime(sentence.end)) {
    return "The start and the end must be numbers, in seconds.";
  }
  if (sentence.end <= sentence.start) {
    return `The end must be after the start (${sentence.start} s).`;
  }
  const emptyUnit = sentence.units?.findIndex((unit) => !unit.text.trim()) ?? -1;
  if (emptyUnit >= 0) return `Unit ${emptyUnit + 1} has no text: fill it in or delete it.`;
  return null;
}

export type ParsedSentence =
  | { sentence: TranscriptSentence; error: null }
  | { sentence: null; error: string };

function isUnitList(value: unknown): value is TranscriptUnit[] {
  return (
    Array.isArray(value) && value.every((unit) => isRecord(unit) && typeof unit.text === "string")
  );
}

/** Reads a sentence typed in the JSON view; explains what is wrong when it is not one. */
export function parseSentence(json: string): ParsedSentence {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { sentence: null, error: `Invalid JSON: ${detail}` };
  }
  if (!isRecord(value) || typeof value.text !== "string") {
    return { sentence: null, error: 'A sentence is an object with a "text".' };
  }
  if (value.units !== undefined && !isUnitList(value.units)) {
    return { sentence: null, error: '"units" must be a list of objects with a "text".' };
  }
  return { sentence: value as TranscriptSentence, error: null };
}

/** The timestamps were corrected by hand: the warning of the pipeline is over. */
function clearFixedFlags(
  original: TranscriptSentence,
  edited: TranscriptSentence,
): TranscriptSentence {
  if (original.start === edited.start && original.end === edited.end) return edited;
  const { checkTimeStamps: _flag, timeStampIssues: _issues, ...fixed } = edited;
  return fixed as TranscriptSentence;
}

/** Copies the values derived from the sentences (start, end, num_words) into their paragraph. */
function refreshParagraph(paragraph: TranscriptParagraph): TranscriptParagraph {
  const { sentences } = paragraph;
  const refreshed = { ...paragraph };
  if ("start" in paragraph) refreshed.start = sentences[0]?.start;
  if ("end" in paragraph) refreshed.end = sentences.at(-1)?.end;
  if ("num_words" in paragraph) {
    refreshed.num_words = sentences.reduce(
      (total, { text }) => total + text.split(/\s+/).filter(Boolean).length,
      0,
    );
  }
  return refreshed;
}

const REVIEW_KEYS = ["start", "text", "confidence", "wordsToCheck", "timeStampIssues"] as const;

/** Same summary as build_review() of the n8n workflow, which writes it first. */
function buildReview(content: TranscriptContent): Record<string, unknown> {
  const entries = listSentences(content);
  const needsReview = entries.filter(
    ({ sentence }) => hasTimestampIssue(sentence) || sentence.wordsToCheck,
  );
  const byConfidence = orderSentences(needsReview, "confidence");
  const toCheck = [
    ...byConfidence.filter(({ sentence }) => hasTimestampIssue(sentence)).sort((a, b) => a.number - b.number),
    ...byConfidence.filter(({ sentence }) => !hasTimestampIssue(sentence)),
  ];
  return {
    sentences: entries.length,
    lowConfidence: entries.filter(({ sentence }) => sentence.wordsToCheck).length,
    timestamps: entries.filter(({ sentence }) => hasTimestampIssue(sentence)).length,
    toCheck: toCheck.map(({ sentence }) =>
      Object.fromEntries(
        REVIEW_KEYS.filter((key) => key in sentence).map((key) => [key, sentence[key]]),
      ),
    ),
  };
}

/**
 * Builds the transcript to save: the original with the edited sentences, and
 * the values derived from them brought up to date. The original is not changed.
 * @param edits - Edited sentences by key (see sentenceKey)
 */
export function applyEdits(
  content: TranscriptContent,
  edits: ReadonlyMap<string, TranscriptSentence>,
): TranscriptContent {
  const paragraphs = content.paragraphs.map((paragraph, p) => {
    const isEdited = paragraph.sentences.some((_s, s) => edits.has(sentenceKey(p, s)));
    if (!isEdited) return paragraph;
    const sentences = paragraph.sentences.map((original, s) => {
      const edited = edits.get(sentenceKey(p, s));
      return edited ? clearFixedFlags(original, edited) : original;
    });
    return refreshParagraph({ ...paragraph, sentences });
  });
  const updated: TranscriptContent = { ...content, paragraphs };
  if ("review" in content) updated.review = buildReview(updated);
  return updated;
}
