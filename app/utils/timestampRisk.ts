import type { SentenceEntry, TranscriptSentence } from "~/types/transcript";

export type TimestampRiskLevel = "high" | "medium" | "low";

export interface TimestampRisk {
  /** 0–1, only meant to sort the sentences: not a probability */
  score: number;
  level: TimestampRiskLevel;
  /** Why the timestamps may be wrong; "" for a low risk */
  reason: string;
}

/** Impossible timestamps: something is wrong for sure. */
const BROKEN_SCORE = 1;
/** Timestamps flagged by the pipeline (checkTimeStamps). */
const FLAGGED_SCORE = 0.95;
/** The speed alone is only a clue: it never outranks the two above. */
const MAX_SPEED_SCORE = 0.9;
/** Doublings of the usual speed (either way) that give MAX_SPEED_SCORE: about 2.8 times. */
const MAX_SPEED_GAP = 1.5;
/** From about 1.4 times faster or slower than usual. */
const MEDIUM_SCORE = 0.3;

/** Readable version of the timeStampIssues codes of the pipeline. */
const ISSUE_LABELS: Record<string, string> = {
  missing: "no timestamp",
  zero_duration: "no duration",
  too_short: "too short for its words",
  too_fast: "too much text for its duration",
  not_after_previous: "starts before the previous sentence",
  overlap: "overlaps the previous sentence",
  after_audio_end: "after the end of the audio",
};

interface Times {
  start: number;
  end: number;
}

/** Whether the pipeline flagged the timestamps of the sentence. */
export function hasTimestampIssue(sentence: TranscriptSentence): boolean {
  return sentence.checkTimeStamps === true;
}

function readTimes({ start, end }: TranscriptSentence): Times | null {
  return typeof start === "number" && typeof end === "number" && end > start
    ? { start, end }
    : null;
}

/** Characters per second, without the spaces; null without valid timestamps. */
function speechSpeed(sentence: TranscriptSentence): number | null {
  const times = readTimes(sentence);
  const length = sentence.text.replace(/\s/g, "").length;
  return times && length > 0 ? length / (times.end - times.start) : null;
}

function median(values: readonly number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? null;
}

/** Code of what makes the timestamps impossible, or null. */
function findBreak(sentence: TranscriptSentence, previous: Times | null): string | null {
  if (typeof sentence.start !== "number" || typeof sentence.end !== "number") return "missing";
  if (sentence.end <= sentence.start) return "zero_duration";
  if (!previous) return null;
  if (sentence.start <= previous.start) return "not_after_previous";
  return sentence.start < previous.end ? "overlap" : null;
}

function speedRisk(speed: number | null, usualSpeed: number | null): TimestampRisk {
  if (speed === null || usualSpeed === null) return { score: 0, level: "low", reason: "" };
  const gap = Math.abs(Math.log2(speed / usualSpeed));
  const score = Math.min(gap / MAX_SPEED_GAP, 1) * MAX_SPEED_SCORE;
  if (score < MEDIUM_SCORE) return { score, level: "low", reason: "" };
  const reason = `${(2 ** gap).toFixed(1)}× ${speed > usualSpeed ? "faster" : "slower"} than usual in this video`;
  return { score, level: "medium", reason };
}

function toRisk(
  entry: SentenceEntry,
  previous: Times | null,
  usualSpeed: number | null,
): TimestampRisk {
  const { sentence } = entry;
  const broken = findBreak(sentence, previous);
  if (broken) return { score: BROKEN_SCORE, level: "high", reason: ISSUE_LABELS[broken] ?? broken };
  // Once corrected by hand, only the new timestamps count.
  if (hasTimestampIssue(sentence) && !entry.areTimesEdited) {
    const reason = (sentence.timeStampIssues ?? [])
      .map((issue) => ISSUE_LABELS[issue] ?? issue)
      .join(", ");
    return { score: FLAGGED_SCORE, level: "high", reason };
  }
  return speedRisk(speechSpeed(sentence), usualSpeed);
}

/**
 * Rates how likely the timestamps of each sentence are wrong: impossible
 * timestamps, then those flagged by the pipeline, then the sentences spoken
 * much faster or slower than the others (a start or an end is misplaced).
 * @param entries - All the sentences of the video, in any order
 * @returns The risks by sentence key
 */
export function timestampRisks(entries: readonly SentenceEntry[]): Map<string, TimestampRisk> {
  const usualSpeed = median(
    entries.map(({ sentence }) => speechSpeed(sentence)).filter((speed) => speed !== null),
  );
  const risks = new Map<string, TimestampRisk>();
  let previous: Times | null = null;
  for (const entry of [...entries].sort((a, b) => a.number - b.number)) {
    risks.set(entry.key, toRisk(entry, previous, usualSpeed));
    previous = readTimes(entry.sentence) ?? previous;
  }
  return risks;
}
