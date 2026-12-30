/**
 * @file Unit tests for transcriptOrder.
 *
 * Covers:
 * - listSentences: numbers and keys across paragraphs
 * - orderSentences: video order; lowest confidence first whatever the
 *   timestamps, unknown last; riskiest timestamps first; ties in video order
 * - isLowConfidence: under 0.7, unknown is not low
 */
import { sentenceEntry, transcriptContent, transcriptSentence } from "~~/tests/fixtures/transcript";
import { isLowConfidence, listSentences, orderSentences } from "./transcriptOrder";

const numbers = (entries: { number: number }[]) => entries.map((entry) => entry.number);

describe("listSentences", () => {
  it("numbers the sentences across the paragraphs", () => {
    const entries = listSentences(transcriptContent());

    expect(numbers(entries)).toEqual([1, 2, 3, 4]);
    expect(entries.map((entry) => entry.key)).toEqual(["0-0", "0-1", "1-0", "1-1"]);
  });
});

describe("orderSentences", () => {
  it("keeps the order of the video", () => {
    const entries = listSentences(transcriptContent());

    expect(orderSentences([...entries], "video")).toEqual(entries);
  });

  it("puts the lowest confidence first, whatever the timestamps", () => {
    const ordered = orderSentences(listSentences(transcriptContent()), "confidence");

    expect(numbers(ordered)).toEqual([4, 2, 3, 1]);
  });

  it("puts the riskiest timestamps first", () => {
    const ordered = orderSentences(listSentences(transcriptContent()), "timestamps");

    expect(numbers(ordered)[0]).toBe(3);
  });

  it("puts unknown confidences last and keeps ties in the order of the video", () => {
    const entries = [
      sentenceEntry(1),
      sentenceEntry(2),
      sentenceEntry(3, { confidence: 0.8 }),
      sentenceEntry(4, { confidence: 0.8 }),
    ];

    expect(numbers(orderSentences(entries, "confidence"))).toEqual([3, 4, 1, 2]);
  });
});

describe("isLowConfidence", () => {
  it.each([
    [0.69, true],
    [0.7, false],
    [undefined, false],
  ])("for a confidence of %s returns %s", (confidence, expected) => {
    expect(isLowConfidence(transcriptSentence({ confidence }))).toBe(expected);
  });
});
