import type { SentenceEntry, TranscriptContent, TranscriptSentence } from "~/types/transcript";

/** Builds a valid sentence; override what the test needs. */
export function transcriptSentence(
  overrides: Partial<TranscriptSentence> = {},
): TranscriptSentence {
  return { text: "Bonjour à tous.", start: 1, end: 2, units: [], ...overrides };
}

/** Builds a sentence with its place in the video. */
export function sentenceEntry(
  number: number,
  overrides: Partial<TranscriptSentence> = {},
): SentenceEntry {
  return { key: `0-${number - 1}`, number, sentence: transcriptSentence(overrides) };
}

/**
 * Two paragraphs, four sentences: 1 is sure, 2 is unsure, 3 has a timestamp
 * issue, 4 is the least sure.
 */
export function transcriptContent(): TranscriptContent {
  return {
    paragraphs: [
      {
        num_words: 4,
        start: 0,
        end: 4,
        sentences: [
          transcriptSentence({ text: "Un deux.", start: 0, end: 2, confidence: 0.95 }),
          transcriptSentence({
            text: "Trois quatre.",
            start: 2,
            end: 4,
            confidence: 0.6,
            wordsToCheck: ["quatre"],
          }),
        ],
      },
      {
        num_words: 3,
        start: 4,
        end: 9,
        sentences: [
          transcriptSentence({
            text: "Cinq.",
            start: 4,
            end: 4.1,
            confidence: 0.9,
            checkTimeStamps: true,
            timeStampIssues: ["too_short"],
          }),
          transcriptSentence({
            text: "Six sept.",
            start: 5,
            end: 9,
            confidence: 0.4,
            wordsToCheck: ["sept"],
          }),
        ],
      },
    ],
  };
}
