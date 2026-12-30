/**
 * @file Unit tests for timestampRisk.
 *
 * Covers:
 * - Impossible timestamps: missing, no duration, before or over the previous sentence
 * - Timestamps flagged by the pipeline, until they are edited; unknown codes kept
 * - Speed compared with the usual one of the video, faster or slower
 * - Order of the scores; entries accepted in any order
 */
import { sentenceEntry } from "~~/tests/fixtures/transcript";
import { timestampRisks } from "./timestampRisk";

// 10 characters in 1 s: the usual speed of the video below.
const TEXT = "abcde fghij";
const usual = (number: number) => sentenceEntry(number, { text: TEXT, start: number * 10, end: number * 10 + 1 });
const VIDEO = [usual(1), usual(2), usual(3), usual(4)];

/** Risk of a fifth sentence, after four usual ones. */
function riskOf(overrides: object, areTimesEdited = false) {
  const entry = { ...sentenceEntry(5, { text: TEXT, start: 50, end: 51, ...overrides }), areTimesEdited };
  return timestampRisks([entry, ...VIDEO]).get(entry.key);
}

describe("timestampRisks", () => {
  it("trusts a sentence at the usual speed", () => {
    expect(riskOf({})).toEqual({ score: 0, level: "low", reason: "" });
  });

  it.each([
    [{ start: null }, "no timestamp"],
    [{ end: 50 }, "no duration"],
    [{ start: 39, end: 60 }, "starts before the previous sentence"],
    [{ start: 40.5, end: 60 }, "overlaps the previous sentence"],
  ])("is certain that %j is wrong", (overrides, reason) => {
    expect(riskOf(overrides)).toEqual({ score: 1, level: "high", reason });
  });

  it("follows the pipeline until the timestamps are edited", () => {
    const flagged = { checkTimeStamps: true, timeStampIssues: ["too_short", "new_code"] };

    expect(riskOf(flagged)).toMatchObject({ level: "high", reason: "too short for its words, new_code" });
    expect(riskOf(flagged, true)?.level).toBe("low");
  });

  it("suspects a sentence much faster or slower than the others", () => {
    expect(riskOf({ end: 50.5 })).toMatchObject({ level: "medium", reason: "2.0× faster than usual in this video" });
    expect(riskOf({ end: 52 })).toMatchObject({ level: "medium", reason: "2.0× slower than usual in this video" });
  });

  it("ranks the certain errors, then the pipeline, then the speed", () => {
    const scores = [
      riskOf({ end: 49 }),
      riskOf({ checkTimeStamps: true }),
      riskOf({ end: 90 }),
      riskOf({ end: 52 }),
      riskOf({}),
    ].map((risk) => risk?.score ?? 0);

    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(new Set(scores).size).toBe(scores.length);
  });
});
