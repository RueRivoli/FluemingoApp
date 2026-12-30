/**
 * @file Unit tests for timeline.
 *
 * Covers:
 * - rangeAround: context on both sides, never before 0
 * - toPercent, rangeTicks
 * - visibleSentences: in range, with valid times
 * - moveEdge: rounded, never before 0, edges never cross
 */
import { sentenceEntry } from "~~/tests/fixtures/transcript";
import { moveEdge, rangeAround, rangeTicks, toPercent, visibleSentences } from "./timeline";

describe("range", () => {
  it("shows what surrounds the sentence", () => {
    expect(rangeAround(10, 20)).toEqual({ start: 6, end: 24 });
    expect(rangeAround(1, 2)).toEqual({ start: 0, end: 4 });
  });

  it("places a time in percent", () => {
    expect(toPercent(6, { start: 5, end: 9 })).toBe(25);
  });

  it("writes round times", () => {
    expect(rangeTicks({ start: 6.3, end: 11.2 })).toEqual([7, 8, 9, 10, 11]);
  });
});

describe("visibleSentences", () => {
  it("keeps the sentences of the range that have valid times", () => {
    const entries = [
      sentenceEntry(1, { start: 0, end: 1 }),
      sentenceEntry(2, { start: 4, end: 6 }),
      sentenceEntry(3, { start: null, end: null }),
      sentenceEntry(4, { start: 7, end: 7 }),
    ];

    const visible = visibleSentences(entries, { start: 5, end: 10 });

    expect(visible.map((entry) => entry.number)).toEqual([2]);
  });
});

describe("moveEdge", () => {
  const times = { start: 2, end: 4 };

  it("moves one edge", () => {
    expect(moveEdge(times, "start", 2.519)).toEqual({ start: 2.52, end: 4 });
    expect(moveEdge(times, "end", 5)).toEqual({ start: 2, end: 5 });
  });

  it("never crosses the other edge nor goes before 0", () => {
    expect(moveEdge(times, "start", 9).start).toBe(3.95);
    expect(moveEdge(times, "end", 0).end).toBe(2.05);
    expect(moveEdge(times, "start", -1).start).toBe(0);
  });
});
