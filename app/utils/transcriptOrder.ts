import type { SentenceEntry, SentenceOrder, TranscriptContent, TranscriptSentence } from "~/types/transcript";
import { timestampRisks } from "~/utils/timestampRisk";

/** Confidence under which the pipeline asks for a review (docs/videos.md of the pipeline). */
export const LOW_CONFIDENCE = 0.7;

/** Identifies a sentence by its place in the transcript. */
export function sentenceKey(paragraphIndex: number, sentenceIndex: number): string {
  return `${paragraphIndex}-${sentenceIndex}`;
}

/** Lists the sentences of all paragraphs, in the order of the video. */
export function listSentences(content: TranscriptContent): SentenceEntry[] {
  return content.paragraphs
    .flatMap((paragraph, p) =>
      paragraph.sentences.map((sentence, s) => ({ key: sentenceKey(p, s), sentence })),
    )
    .map((entry, index) => ({ ...entry, number: index + 1 }));
}

/** Whether the transcription is unsure of the sentence; false when it has no confidence. */
export function isLowConfidence(sentence: TranscriptSentence): boolean {
  return typeof sentence.confidence === "number" && sentence.confidence < LOW_CONFIDENCE;
}

/** Rank of each sentence, the smallest first; ties keep the order of the video. */
function rankBy(
  entries: readonly SentenceEntry[],
  order: SentenceOrder,
): (entry: SentenceEntry) => number {
  if (order === "video") return (entry) => entry.number;
  // Unknown confidence last.
  if (order === "confidence") return ({ sentence }) => sentence.confidence ?? Infinity;
  const risks = timestampRisks(entries);
  return ({ key }) => -(risks.get(key)?.score ?? 0);
}

/**
 * Orders the sentences: as in the video, the lowest confidence first, or the
 * timestamps most likely to be wrong first. Ties keep the video order.
 * @param entries - All the sentences of the video
 */
export function orderSentences(
  entries: readonly SentenceEntry[],
  order: SentenceOrder,
): SentenceEntry[] {
  const rank = rankBy(entries, order);
  return [...entries].sort((a, b) => {
    const [rankA, rankB] = [rank(a), rank(b)];
    // Infinity - Infinity is NaN: equal ranks are handled first.
    return rankA === rankB ? a.number - b.number : rankA - rankB;
  });
}
