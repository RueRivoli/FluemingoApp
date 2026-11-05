/**
 * @file Unit tests for the language helpers.
 *
 * Covers:
 * - toTargetLanguage: supported codes in any casing, null for empty or unknown values
 * - languageName: English name of a code in any casing, null for empty or unknown codes
 */
import { languageName, toTargetLanguage } from "./languages";

describe("toTargetLanguage", () => {
  it.each([
    ["fr", "fr"],
    ["en", "en"],
    ["es", "es"],
    ["EN", "en"],
  ])("maps %s to %s", (input, expected) => {
    expect(toTargetLanguage(input)).toBe(expected);
  });

  it.each(["de", "", null])("returns null for %p", (input) => {
    expect(toTargetLanguage(input)).toBeNull();
  });
});

describe("languageName", () => {
  it.each([
    ["fr", "French"],
    ["DE", "German"],
    ["ja", "Japanese"],
  ])("names %s %s", (code, name) => {
    expect(languageName(code)).toBe(name);
  });

  it.each([null, "", "xx", "toString"])("returns null for %p", (code) => {
    expect(languageName(code)).toBeNull();
  });
});
