/**
 * Transcript of a video ({lang}_videos.content, video.json in the content
 * pipeline): paragraphs > sentences > units. Index signatures keep the fields
 * this app does not know: the editor must never drop them.
 */

/** A word or expression, with its translations (textEn, textJa…) and notes (noteEn…). */
export interface TranscriptUnit {
  text: string;
  /** Set in the back-office on a unit that still has to be corrected; absent otherwise */
  toCorrect?: boolean;
  [key: string]: unknown;
}

export interface TranscriptSentence {
  text: string;
  /** Seconds; missing when the transcription could not place the sentence */
  start?: number | null;
  end?: number | null;
  units?: TranscriptUnit[];
  /** 0–1, probability of the least certain word; only on recent transcripts */
  confidence?: number;
  /** Words the transcription is not sure of */
  wordsToCheck?: string[];
  /** Set by the pipeline when the timestamps look wrong, with the reasons */
  checkTimeStamps?: boolean;
  timeStampIssues?: string[];
  [key: string]: unknown;
}

export interface TranscriptParagraph {
  sentences: TranscriptSentence[];
  [key: string]: unknown;
}

export interface TranscriptContent {
  paragraphs: TranscriptParagraph[];
  [key: string]: unknown;
}

/** A sentence with its place in the video. */
export interface SentenceEntry {
  /** Stable while editing: "paragraph-sentence" indexes */
  key: string;
  /** Position in the video, from 1 */
  number: number;
  sentence: TranscriptSentence;
  /** The timestamps were changed and not saved yet */
  areTimesEdited?: boolean;
}

/** Order of the sentences in the editor. */
export const SENTENCE_ORDERS = ["confidence", "timestamps", "video"] as const;

export type SentenceOrder = (typeof SENTENCE_ORDERS)[number];
