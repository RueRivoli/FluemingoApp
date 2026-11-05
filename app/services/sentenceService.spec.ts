/**
 * @file Unit tests for sentenceService.
 *
 * Covers:
 * - generateExampleSentence: calls the generate-sentence Edge Function with
 *   its snake_case fields, returns the trimmed sentence and translation, null
 *   without a sentence, null translation when empty, throws on error
 */
import { useSupabase } from "~/composables/useSupabase";

import { generateExampleSentence, type ExampleSentenceRequest } from "./sentenceService";

jest.mock("~/composables/useSupabase");

const REQUEST: ExampleSentenceRequest = {
  word: "un projet",
  translatedWord: "a project",
  targetLanguageName: "French",
  sourceLanguageName: "English",
};

/** Fakes supabase.functions.invoke resolving to `result`. */
function mockInvoke(result: { data: unknown; error: unknown }) {
  const invoke = jest.fn(() => Promise.resolve(result));
  jest
    .mocked(useSupabase)
    .mockReturnValue({ functions: { invoke } } as unknown as ReturnType<typeof useSupabase>);
  return invoke;
}

describe("sentenceService", () => {
  describe("generateExampleSentence", () => {
    it("calls the generate-sentence function with the word and languages", async () => {
      const invoke = mockInvoke({ data: { sentence: "x" }, error: null });

      await generateExampleSentence(REQUEST);

      expect(invoke).toHaveBeenCalledWith("generate-sentence", {
        body: {
          word: "un projet",
          translated_word: "a project",
          target_language_name: "French",
          source_language_name: "English",
        },
      });
    });

    it("returns the trimmed sentence and its translation", async () => {
      mockInvoke({
        data: { sentence: " J'ai un projet. ", translation: " I have a project. " },
        error: null,
      });

      await expect(generateExampleSentence(REQUEST)).resolves.toEqual({
        sentence: "J'ai un projet.",
        translation: "I have a project.",
      });
    });

    it("has no translation when the function returns an empty one", async () => {
      mockInvoke({ data: { sentence: "J'ai un projet.", translation: "" }, error: null });

      await expect(generateExampleSentence(REQUEST)).resolves.toEqual({
        sentence: "J'ai un projet.",
        translation: null,
      });
    });

    it.each([null, {}, { sentence: "  " }])("returns null for %p", async (data) => {
      mockInvoke({ data, error: null });

      await expect(generateExampleSentence(REQUEST)).resolves.toBeNull();
    });

    it("throws the function error", async () => {
      const error = new Error("Rate limit exceeded");
      mockInvoke({ data: null, error });

      await expect(generateExampleSentence(REQUEST)).rejects.toBe(error);
    });
  });
});
