/**
 * @file Unit tests for transcriptEditor.
 *
 * Covers:
 * - roundTime, sentenceDuration
 * - sentenceProblem: empty text, missing time, end not after start,
 *   unit without text
 * - parseSentence: valid sentence, broken JSON, wrong shapes
 * - applyEdits: only the edited sentence changes, original untouched, unknown
 *   fields kept, timestamp warning removed only when the times change,
 *   paragraph start/end/num_words and review brought up to date
 */
import { transcriptContent, transcriptSentence } from "~~/tests/fixtures/transcript";
import type { TranscriptSentence } from "~/types/transcript";
import { applyEdits, parseSentence, roundTime, sentenceDuration, sentenceProblem } from "./transcriptEditor";

describe("times", () => {
  it("rounds to 10 ms", () => {
    expect(roundTime(65.90000000000001)).toBe(65.9);
  });

  it("measures a sentence, or returns null without valid times", () => {
    expect(sentenceDuration(transcriptSentence({ start: 1.1, end: 3.3 }))).toBe(2.2);
    expect(sentenceDuration(transcriptSentence({ start: null }))).toBeNull();
    expect(sentenceDuration(transcriptSentence({ start: 3, end: 1 }))).toBeNull();
  });
});

describe("sentenceProblem", () => {
  it("accepts a valid sentence", () => {
    expect(sentenceProblem(transcriptSentence())).toBeNull();
  });

  it.each([
    [{ text: "  " }, "empty"],
    [{ start: null }, "numbers"],
    [{ start: 5, end: 4 }, "after the start"],
    [{ start: 5, end: 5 }, "after the start"],
    [{ units: [{ text: "un" }, { text: " " }] }, "Unit 2 has no text"],
  ])("refuses %j", (overrides, message) => {
    expect(sentenceProblem(transcriptSentence(overrides))).toContain(message);
  });
});

describe("parseSentence", () => {
  it("reads a sentence", () => {
    expect(parseSentence('{"text":"Oui","units":[{"text":"Oui"}]}')).toEqual({
      sentence: { text: "Oui", units: [{ text: "Oui" }] },
      error: null,
    });
  });

  it.each([
    ["{", "Invalid JSON"],
    ["[]", '"text"'],
    ['{"start":1}', '"text"'],
    ['{"text":"Oui","units":{}}', '"units"'],
    ['{"text":"Oui","units":[1]}', '"units"'],
  ])("explains what is wrong in %s", (json, message) => {
    const parsed = parseSentence(json);

    expect(parsed.sentence).toBeNull();
    expect(parsed.error).toContain(message);
  });
});

describe("applyEdits", () => {
  const edit = (key: string, sentence: TranscriptSentence) => new Map([[key, sentence]]);

  it("only changes the edited sentence, in a copy", () => {
    const content = { ...transcriptContent(), custom: "kept" };
    const edited = transcriptSentence({ text: "Un deux trois.", start: 0.5, end: 2 });

    const updated = applyEdits(content, edit("0-0", edited));

    expect(updated.paragraphs[0]?.sentences[0]).toEqual(edited);
    expect(updated.paragraphs[0]?.sentences[1]).toBe(content.paragraphs[0]?.sentences[1]);
    expect(updated.paragraphs[1]).toBe(content.paragraphs[1]);
    expect(updated.custom).toBe("kept");
    expect(content.paragraphs[0]?.sentences[0]?.text).toBe("Un deux.");
  });

  it("updates the times and the word count of the paragraph", () => {
    const edited = transcriptSentence({ text: "Un deux trois.", start: 0.5, end: 2 });

    const [paragraph] = applyEdits(transcriptContent(), edit("0-0", edited)).paragraphs;

    expect(paragraph).toMatchObject({ start: 0.5, end: 4, num_words: 5 });
  });

  it("removes the timestamp warning once the times are corrected", () => {
    const content = transcriptContent();
    const flagged = content.paragraphs[1]?.sentences[0] as TranscriptSentence;

    const updated = applyEdits(content, edit("1-0", { ...flagged, end: 4.8 }));

    expect(updated.paragraphs[1]?.sentences[0]).not.toHaveProperty("checkTimeStamps");
    expect(updated.paragraphs[1]?.sentences[0]).not.toHaveProperty("timeStampIssues");
  });

  it("keeps the timestamp warning when only the text changes", () => {
    const content = transcriptContent();
    const flagged = content.paragraphs[1]?.sentences[0] as TranscriptSentence;

    const updated = applyEdits(content, edit("1-0", { ...flagged, text: "Cinq !" }));

    expect(updated.paragraphs[1]?.sentences[0]?.checkTimeStamps).toBe(true);
  });

  it("rebuilds the review summary when the transcript has one", () => {
    const content = { ...transcriptContent(), review: {} };
    const flagged = content.paragraphs[1]?.sentences[0] as TranscriptSentence;

    const updated = applyEdits(content, edit("1-0", { ...flagged, end: 4.8 }));

    expect(updated.review).toEqual({
      sentences: 4,
      lowConfidence: 2,
      timestamps: 0,
      toCheck: [
        { start: 5, text: "Six sept.", confidence: 0.4, wordsToCheck: ["sept"] },
        { start: 2, text: "Trois quatre.", confidence: 0.6, wordsToCheck: ["quatre"] },
      ],
    });
  });

  it("does not add a review to a transcript without one", () => {
    expect(applyEdits(transcriptContent(), new Map())).not.toHaveProperty("review");
  });
});
