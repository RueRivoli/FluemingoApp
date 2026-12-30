import type { TranscriptUnit } from "~/types/transcript";

// Per-language values of a unit: textEn, textJa…
const TRANSLATION_KEY = /^text[A-Z]/;

/**
 * Finds each unit in the sentence, in order, as the reader does (toSegments in
 * subtitles.ts): a unit is looked up after the previous one that was found.
 * @returns The index of each unit in the text, -1 when it is not found
 */
export function locateUnits(text: string, units: readonly TranscriptUnit[]): number[] {
  let cursor = 0;
  return units.map((unit) => {
    const index = unit.text ? text.indexOf(unit.text, cursor) : -1;
    if (index >= 0) cursor = index + unit.text.length;
    return index;
  });
}

/** Units with a text that the reader would skip: the sentence does not contain them there. */
export function findMissingUnits(text: string, units: readonly TranscriptUnit[]): string[] {
  const positions = locateUnits(text, units);
  return units
    .filter((unit, index) => unit.text !== "" && (positions[index] ?? -1) < 0)
    .map((unit) => unit.text);
}

/** Text of the sentence that no unit covers at this place; "" when unknown. */
function uncoveredText(text: string, units: readonly TranscriptUnit[], index: number): string {
  const positions = locateUnits(text, units);
  const previous = units[index - 1];
  const previousStart = previous ? (positions[index - 1] ?? -1) : 0;
  const end = index < units.length ? (positions[index] ?? -1) : text.length;
  if (previousStart < 0 || end < 0) return "";
  return text.slice(previousStart + (previous?.text.length ?? 0), end).trim();
}

/**
 * Inserts a unit. Its text is what the units around it leave out of the
 * sentence, or empty when they already cover it.
 * @param index - Place of the new unit: 0 for the first, units.length for the last
 */
export function insertUnit(
  text: string,
  units: readonly TranscriptUnit[],
  index: number,
): TranscriptUnit[] {
  const unit: TranscriptUnit = { text: uncoveredText(text, units, index) };
  if (unit.text && !/[\p{L}\p{N}]/u.test(unit.text)) unit.punctuation = true;
  return [...units.slice(0, index), unit, ...units.slice(index)];
}

/** Copy of the unit, marked as to be corrected or not (the property is then removed). */
export function setToCorrect(unit: TranscriptUnit, isToCorrect: boolean): TranscriptUnit {
  const { toCorrect: _previous, ...rest } = unit;
  return isToCorrect ? { ...rest, toCorrect: true } : rest;
}

/**
 * Splits a unit into one unit per word, to translate again. Unchanged when it
 * has a single word. The words stay to be corrected if the unit was.
 */
export function splitUnit(units: readonly TranscriptUnit[], index: number): TranscriptUnit[] {
  const words = units[index]?.text.split(/\s+/).filter(Boolean) ?? [];
  if (words.length < 2) return [...units];
  return units.flatMap((unit, i) =>
    i === index ? words.map((text) => setToCorrect({ text }, unit.toCorrect === true)) : [unit],
  );
}

/** Text covering two units as written in the sentence ("ai" + "besoin" → "ai besoin"). */
function mergedText(
  text: string,
  units: readonly TranscriptUnit[],
  index: number,
  next: TranscriptUnit,
): string {
  const positions = locateUnits(text, units);
  const start = positions[index] ?? -1;
  const nextStart = positions[index + 1] ?? -1;
  if (start < 0 || nextStart < 0) return `${units[index]?.text ?? ""} ${next.text}`.trim();
  return text.slice(start, nextStart + next.text.length);
}

/**
 * Merges a unit with the next one. The first one keeps its fields; the
 * translations of both are joined.
 */
export function mergeWithNext(
  text: string,
  units: readonly TranscriptUnit[],
  index: number,
): TranscriptUnit[] {
  const unit = units[index];
  const next = units[index + 1];
  if (!unit || !next) return [...units];

  const merged: TranscriptUnit = { ...unit, text: mergedText(text, units, index, next) };
  delete merged.punctuation;
  if (next.toCorrect === true) merged.toCorrect = true;
  for (const [key, value] of Object.entries(next)) {
    if (!TRANSLATION_KEY.test(key) || typeof value !== "string") continue;
    merged[key] = [unit[key], value].filter(Boolean).join(" ");
  }
  return [...units.slice(0, index), merged, ...units.slice(index + 2)];
}

// Optional in the transcripts: removed rather than stored empty.
const OPTIONAL_KEY = /^(basis|note[A-Z].*)$/;

/** Copy of the unit with a field changed; emptied optional fields are removed. */
export function setUnitField(unit: TranscriptUnit, key: string, value: string): TranscriptUnit {
  const updated: TranscriptUnit = { ...unit, [key]: value };
  if (value === "" && OPTIONAL_KEY.test(key)) delete updated[key];
  return updated;
}
