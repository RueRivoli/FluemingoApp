/**
 * @file Unit tests for unitConfidence.
 *
 * Covers:
 * - Exact value for the only unit holding the only doubtful word, even inside a longer unit
 * - Minimum when several units or words are possible, and for the other units
 * - A doubtful word that is in no unit lowers the minimum of all units
 * - Whole words only; special characters
 * - null for punctuation and without confidence
 */
import { transcriptSentence } from "~~/tests/fixtures/transcript";
import { unitConfidences } from "./unitConfidence";

const units = (...texts: string[]) => texts.map((text) => ({ text }));
const compute = (sentence: object, ...texts: string[]) =>
  unitConfidences(transcriptSentence(sentence), units(...texts));

const AT_LEAST_LIMIT = { value: 0.7, isExact: false, isLow: false };

describe("unitConfidences", () => {
  it("gives the exact value to the unit that holds the doubtful word", () => {
    expect(compute({ confidence: 0.59, wordsToCheck: ["avez"] }, "vous", "avez pas")).toEqual([
      AT_LEAST_LIMIT,
      { value: 0.59, isExact: true, isLow: true },
    ]);
  });

  it("gives a minimum when the word is in several units", () => {
    const low = { value: 0.54, isExact: false, isLow: true };

    expect(compute({ confidence: 0.54, wordsToCheck: ["pour"] }, "pour", "pour qu'")).toEqual([low, low]);
  });

  it("gives a minimum when several words are doubtful", () => {
    const low = { value: 0.4, isExact: false, isLow: true };

    expect(compute({ confidence: 0.4, wordsToCheck: ["un", "deux"] }, "un", "deux")).toEqual([low, low]);
  });

  it("does not claim more than the sentence when the word is in no unit", () => {
    expect(compute({ confidence: 0.5, wordsToCheck: ["qu'il"] }, "qu'", "il")).toEqual([
      { value: 0.5, isExact: false, isLow: false },
      { value: 0.5, isExact: false, isLow: false },
    ]);
  });

  it("uses the confidence of a sure sentence as the minimum", () => {
    expect(compute({ confidence: 0.94 }, "Ils")).toEqual([{ value: 0.94, isExact: false, isLow: false }]);
    expect(compute({ confidence: 1 }, "Ils")).toEqual([{ value: 1, isExact: true, isLow: false }]);
  });

  it("only matches whole words, whatever their characters", () => {
    const result = compute({ confidence: 0.6, wordsToCheck: ["l'acc", "(ah?)"] }, "l'accord", "l'acc", "(ah?)");

    expect(result.map((unit) => unit?.isLow)).toEqual([false, true, true]);
  });

  it("has nothing to say about punctuation or without confidence", () => {
    const punctuation = [{ text: ",", punctuation: true }];

    expect(unitConfidences(transcriptSentence({ confidence: 0.9 }), punctuation)).toEqual([null]);
    expect(compute({}, "Ils")).toEqual([null]);
  });
});
