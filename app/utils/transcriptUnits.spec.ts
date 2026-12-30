/**
 * @file Unit tests for transcriptUnits.
 *
 * Covers:
 * - findMissingUnits: units absent from the sentence or in the wrong order
 * - insertUnit: first, middle, last; text left out by the other units; punctuation
 * - setToCorrect: property added, then removed; kept by a split and a merge
 * - splitUnit: one unit per word, unchanged for a single word
 * - mergeWithNext: text as in the sentence, joined translations, punctuation
 *   flag dropped, unchanged for the last unit
 * - setUnitField: optional fields removed when emptied, original untouched
 */
import {
  findMissingUnits,
  insertUnit,
  mergeWithNext,
  setToCorrect,
  setUnitField,
  splitUnit,
} from "./transcriptUnits";

const units = (...texts: string[]) => texts.map((text) => ({ text }));

describe("findMissingUnits", () => {
  it("finds nothing when the units follow the sentence", () => {
    expect(findMissingUnits("J'ai besoin de toi.", units("J'", "ai besoin de", "toi", "."))).toEqual([]);
  });

  it("ignores a unit without text", () => {
    expect(findMissingUnits("un deux", units("un", "", "deux"))).toEqual([]);
  });

  it("reports absent units and units in the wrong order", () => {
    expect(findMissingUnits("un deux trois", units("deux", "un", "quatre", "trois"))).toEqual([
      "un",
      "quatre",
    ]);
  });
});

describe("insertUnit", () => {
  const TEXT = "un deux trois.";

  it.each([
    [["deux", "trois", "."], 0, ["un", "deux", "trois", "."]],
    [["un", "trois", "."], 1, ["un", "deux", "trois", "."]],
    [["un", "deux"], 2, ["un", "deux", "trois."]],
    [[], 0, [TEXT]],
  ])("fills what %j leaves out at %i", (texts, index, expected) => {
    expect(insertUnit(TEXT, units(...texts), index)).toEqual(units(...expected));
  });

  it("is empty when nothing is left out or a neighbour is not in the sentence", () => {
    expect(insertUnit(TEXT, units("un", "deux"), 1)).toEqual(units("un", "", "deux"));
    expect(insertUnit(TEXT, units("absent", "trois"), 1)).toEqual(units("absent", "", "trois"));
  });

  it("recognises punctuation", () => {
    expect(insertUnit(TEXT, units("un", "deux", "trois"), 3).at(-1)).toEqual({
      text: ".",
      punctuation: true,
    });
  });
});

describe("setToCorrect", () => {
  it("adds the property, and removes it", () => {
    const marked = setToCorrect({ text: "ai", textEn: "have" }, true);

    expect(marked).toEqual({ text: "ai", textEn: "have", toCorrect: true });
    expect(setToCorrect(marked, false)).toEqual({ text: "ai", textEn: "have" });
  });

  it("survives a split and a merge", () => {
    expect(splitUnit([{ text: "ai besoin", toCorrect: true }], 0)).toEqual([
      { text: "ai", toCorrect: true },
      { text: "besoin", toCorrect: true },
    ]);
    expect(mergeWithNext("un deux", [{ text: "un" }, { text: "deux", toCorrect: true }], 0)).toEqual([
      { text: "un deux", toCorrect: true },
    ]);
  });
});

describe("splitUnit", () => {
  it("makes one unit per word", () => {
    expect(splitUnit([{ text: "a" }, { text: "ai besoin de", textEn: "need" }], 1)).toEqual(
      units("a", "ai", "besoin", "de"),
    );
  });

  it("leaves a single word as it is", () => {
    const list = [{ text: "toi", textEn: "you" }];

    expect(splitUnit(list, 0)).toEqual(list);
  });
});

describe("mergeWithNext", () => {
  it("takes the text from the sentence and joins the translations", () => {
    const list = [
      { text: "J'", type: "pronoun", textEn: "I" },
      { text: "ai", type: "verb", textEn: "have", textEs: "tengo" },
      { text: "faim" },
    ];

    expect(mergeWithNext("J'ai faim", list, 0)).toEqual([
      { text: "J'ai", type: "pronoun", textEn: "I have", textEs: "tengo" },
      { text: "faim" },
    ]);
  });

  it("joins with a space when the units are not in the sentence", () => {
    expect(mergeWithNext("autre", units("un", "deux"), 0)).toEqual(units("un deux"));
  });

  it("is no longer punctuation once merged", () => {
    const [merged] = mergeWithNext("« Oui", [{ text: "«", punctuation: true }, { text: "Oui" }], 0);

    expect(merged).toEqual({ text: "« Oui" });
  });

  it("does nothing on the last unit", () => {
    expect(mergeWithNext("un deux", units("un", "deux"), 1)).toEqual(units("un", "deux"));
  });
});

describe("setUnitField", () => {
  it("changes a copy", () => {
    const unit = { text: "ai", textEn: "have" };

    expect(setUnitField(unit, "textEn", "has")).toEqual({ text: "ai", textEn: "has" });
    expect(unit.textEn).toBe("have");
  });

  it("removes an emptied note but keeps an emptied translation", () => {
    const unit = { text: "ai", textEn: "have", noteEn: "verb" };

    expect(setUnitField(unit, "noteEn", "")).toEqual({ text: "ai", textEn: "have" });
    expect(setUnitField(unit, "textEn", "")).toEqual({ text: "ai", textEn: "", noteEn: "verb" });
  });
});
