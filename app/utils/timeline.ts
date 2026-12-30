import type { SentenceEntry } from "~/types/transcript";
import { roundTime } from "~/utils/transcriptEditor";

/** Part of the video shown by the timeline, in seconds. */
export interface TimeRange {
  start: number;
  end: number;
}

/** Shortest sentence a drag can produce, in seconds. */
export const MIN_SENTENCE_SECONDS = 0.05;

// Context around the sentence: enough to see its neighbours, while a short
// sentence stays wide enough to be grabbed.
const MIN_CONTEXT_SECONDS = 2;
const CONTEXT_RATIO = 0.4;
const TICK_STEPS = [0.5, 1, 2, 5, 10, 30, 60];
const MAX_TICKS = 6;

/** Range showing a sentence and what surrounds it. */
export function rangeAround(start: number, end: number): TimeRange {
  const margin = Math.max(MIN_CONTEXT_SECONDS, (end - start) * CONTEXT_RATIO);
  return { start: Math.max(0, start - margin), end: end + margin };
}

/** Position of a time in the range, in percent (outside 0–100 when out of the range). */
export function toPercent(time: number, range: TimeRange): number {
  return ((time - range.start) / (range.end - range.start)) * 100;
}

/** Round times to write under the timeline. */
export function rangeTicks(range: TimeRange): number[] {
  const length = range.end - range.start;
  const step = TICK_STEPS.find((candidate) => length / candidate <= MAX_TICKS) ?? length;
  const ticks: number[] = [];
  for (let time = Math.ceil(range.start / step) * step; time < range.end; time += step) {
    ticks.push(roundTime(time));
  }
  return ticks;
}

/** Sentences with timestamps that are at least partly in the range. */
export function visibleSentences(
  entries: readonly SentenceEntry[],
  range: TimeRange,
): (SentenceEntry & TimeRange)[] {
  return entries.flatMap((entry) => {
    const { start, end } = entry.sentence;
    if (typeof start !== "number" || typeof end !== "number") return [];
    return end > start && end >= range.start && start <= range.end
      ? [{ ...entry, start, end }]
      : [];
  });
}

/** Moves one edge of a sentence, which never crosses the other one. */
export function moveEdge(times: TimeRange, edge: keyof TimeRange, time: number): TimeRange {
  return edge === "start"
    ? {
        ...times,
        start: roundTime(Math.min(Math.max(0, time), times.end - MIN_SENTENCE_SECONDS)),
      }
    : { ...times, end: roundTime(Math.max(time, times.start + MIN_SENTENCE_SECONDS)) };
}
