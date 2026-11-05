/**
 * @file Unit tests for useVocabularySaving.
 *
 * Covers:
 * - Saving: the word shows saved at once, its flashcard is created on the
 *   content, the new flashcard id is kept, then generate-sentence is called
 *   in the user's languages and its sentence stored on the flashcard
 * - Example generation is skipped without a translation or a known language,
 *   and its failure leaves the word saved
 * - Removing: the word shows unsaved at once and its flashcard is deleted; a
 *   word the user added leaves the Personal list
 * - Failures: the word goes back to its state and hasError is set
 * - A second click while the first request runs is ignored
 */
import { flushPromises } from "@vue/test-utils";
import { ref } from "vue";
import * as flashcardService from "~/services/flashcardService";
import { generateExampleSentence } from "~/services/sentenceService";
import { useUserStore } from "~/stores/user";
import type { ContentVocabulary, VocabularyItem } from "~/types/vocabulary";

import { useVocabularySaving } from "./useVocabularySaving";

jest.mock("~/services/flashcardService");
jest.mock("~/services/sentenceService");
// Only the two languages are read from the store.
jest.mock("~/stores/user");

const VIDEO_ID = 5;
const DB_ERROR = new Error("permission denied for table fr_flashcards");

function word(overrides: Partial<VocabularyItem> = {}): VocabularyItem {
  return {
    id: 40,
    text: "un projet",
    type: "nm",
    translation: "a project",
    audioUrl: null,
    exampleSentence: "C'est un beau projet.",
    exampleTranslation: "It's a fine project.",
    basis: "projet",
    note: null,
    properName: false,
    status: null,
    isAddedByUser: false,
    ...overrides,
  };
}

const SAVED_WORD = word({ status: "saved", flashcardId: 99 });
const PERSONAL_WORD = word({
  id: 99,
  text: "une crue",
  status: "saved",
  flashcardId: 99,
  isAddedByUser: true,
});

/** Runs the composable on a video with one main word and one personal word. */
function factory(mainWord = word()) {
  const vocabulary = ref<ContentVocabulary | null>({
    mainVocabulary: [mainWord],
    personalVocabulary: [PERSONAL_WORD],
  });
  const api = useVocabularySaving(vocabulary, ref(VIDEO_ID));
  const main = () => vocabulary.value?.mainVocabulary[0];
  return { api, vocabulary, main };
}

function setLanguages(contentLanguage: string, nativeLanguage: string | null) {
  jest.mocked(useUserStore).mockReturnValue({
    contentLanguage,
    nativeLanguage,
  } as unknown as ReturnType<typeof useUserStore>);
}

beforeEach(() => {
  jest.clearAllMocks();
  setLanguages("fr", "en");
  jest.mocked(flashcardService.saveFlashcard).mockResolvedValue(99);
  jest.mocked(flashcardService.deleteFlashcard).mockResolvedValue();
  jest.mocked(flashcardService.updateFlashcardExample).mockResolvedValue();
  jest
    .mocked(generateExampleSentence)
    .mockResolvedValue({ sentence: "J'ai un projet.", translation: "I have a project." });
});

describe("useVocabularySaving", () => {
  describe("saving a word", () => {
    it("shows the word saved before the flashcard is created", () => {
      const { api, main } = factory();

      void api.toggleSaved(word(), true);

      expect(main()?.status).toBe("saved");
    });

    it("creates the word's flashcard on the content and keeps its id", async () => {
      const { api, main } = factory();

      await api.toggleSaved(word(), true);

      expect(flashcardService.saveFlashcard).toHaveBeenCalledWith(word(), VIDEO_ID);
      expect(main()).toMatchObject({ status: "saved", flashcardId: 99 });
    });

    it("asks generate-sentence for an example and stores it on the flashcard", async () => {
      const { api } = factory();

      await api.toggleSaved(word(), true);
      await flushPromises();

      expect(generateExampleSentence).toHaveBeenCalledWith({
        word: "un projet",
        translatedWord: "a project",
        targetLanguageName: "French",
        sourceLanguageName: "English",
      });
      expect(flashcardService.updateFlashcardExample).toHaveBeenCalledWith(
        99,
        "J'ai un projet.",
        "I have a project.",
      );
    });

    it.each([
      ["the word has no translation", () => word({ translation: null }), "en"],
      ["the user's language is unknown", () => word(), null],
    ])("skips the example when %s", async (_label, makeWord, nativeLanguage) => {
      setLanguages("fr", nativeLanguage);
      const { api } = factory(makeWord());

      await api.toggleSaved(makeWord(), true);
      await flushPromises();

      expect(generateExampleSentence).not.toHaveBeenCalled();
    });

    it("keeps the word saved when the example cannot be generated", async () => {
      jest.mocked(generateExampleSentence).mockRejectedValue(new Error("Rate limit exceeded"));
      const { api, main } = factory();

      await api.toggleSaved(word(), true);
      await flushPromises();

      expect(main()).toMatchObject({ status: "saved", flashcardId: 99 });
      expect(api.hasError.value).toBe(false);
      expect(flashcardService.updateFlashcardExample).not.toHaveBeenCalled();
    });

    it("puts the bookmark back and flags the error when the save fails", async () => {
      jest.mocked(flashcardService.saveFlashcard).mockRejectedValue(DB_ERROR);
      const { api, main } = factory();

      await api.toggleSaved(word(), true);

      expect(main()?.status).toBeNull();
      expect(api.hasError.value).toBe(true);
      expect(generateExampleSentence).not.toHaveBeenCalled();
    });
  });

  describe("removing a word", () => {
    it("shows the word unsaved and deletes its flashcard", async () => {
      const { api, main } = factory(SAVED_WORD);

      const removal = api.toggleSaved(SAVED_WORD, false);
      expect(main()?.status).toBeNull();
      await removal;

      expect(flashcardService.deleteFlashcard).toHaveBeenCalledWith(99);
      expect(main()).toMatchObject({ status: null, flashcardId: undefined });
    });

    it("takes a word the user added out of the Personal list", async () => {
      const { api, vocabulary } = factory();

      await api.toggleSaved(PERSONAL_WORD, false);

      expect(vocabulary.value?.personalVocabulary).toEqual([]);
      expect(vocabulary.value?.mainVocabulary).toHaveLength(1);
    });

    it("puts the bookmark back and flags the error when the delete fails", async () => {
      jest.mocked(flashcardService.deleteFlashcard).mockRejectedValue(DB_ERROR);
      const { api, main } = factory(SAVED_WORD);

      await api.toggleSaved(SAVED_WORD, false);

      expect(main()).toMatchObject({ status: "saved", flashcardId: 99 });
      expect(api.hasError.value).toBe(true);
    });

    it("does nothing for a word without flashcard", async () => {
      const { api } = factory();

      await api.toggleSaved(word(), false);

      expect(flashcardService.deleteFlashcard).not.toHaveBeenCalled();
    });
  });

  it("ignores a second click while the first request runs", async () => {
    const { api } = factory();

    const first = api.toggleSaved(word(), true);
    await api.toggleSaved(word({ status: "saved" }), false);
    await first;

    expect(flashcardService.saveFlashcard).toHaveBeenCalledTimes(1);
    expect(flashcardService.deleteFlashcard).not.toHaveBeenCalled();
  });
});
