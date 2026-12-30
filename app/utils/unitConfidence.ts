import type { TranscriptSentence, TranscriptUnit } from "~/types/transcript";
import { LOW_CONFIDENCE } from "~/utils/transcriptOrder";

export interface UnitConfidence {
  /** 0–1 */
  value: number;
  /** false: the confidence is at least `value` */
  isExact: boolean;
  /** The unit may hold a word the transcription is not sure of */
  isLow: boolean;
}

const REGEXP_SPECIALS = /[.*+?^${}()|[\]\\]/g;

/** Whether a text holds a word, not as a part of another one ("acc" is not in "accord"). */
function holdsWord(text: string, word: string): boolean {
  const escaped = word.replace(REGEXP_SPECIALS, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(text);
}

/**
 * Deduces the confidence of each unit. The pipeline only keeps the confidence
 * of the least certain word of the sentence, and the words under
 * LOW_CONFIDENCE (wordsToCheck). So the value is exact for the only unit that
 * holds the only doubtful word, and a minimum for the others.
 * @returns One value per unit; null for punctuation and without confidence
 */
export function unitConfidences(
  sentence: TranscriptSentence,
  units: readonly TranscriptUnit[],
): (UnitConfidence | null)[] {
  const { confidence, wordsToCheck: words = [] } = sentence;
  if (typeof confidence !== "number") return units.map(() => null);

  const isDoubtful = units.map((unit) => words.some((word) => holdsWord(unit.text, word)));
  const isExact = words.length === 1 && isDoubtful.filter(Boolean).length === 1;
  // A doubtful word that is in no unit ("qu'il" cut in two) may be anywhere.
  const areAllLocated = words.every((word) => units.some((unit) => holdsWord(unit.text, word)));
  const minimum = areAllLocated ? Math.max(confidence, LOW_CONFIDENCE) : confidence;

  return units.map((unit, index) => {
    if (unit.punctuation === true) return null;
    return isDoubtful[index]
      ? { value: confidence, isExact, isLow: true }
      : { value: minimum, isExact: minimum === 1, isLow: false };
  });
}
