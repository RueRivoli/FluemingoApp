import { ref, type Ref } from "vue";
import * as flashcardService from "~/services/flashcardService";
import { generateExampleSentence } from "~/services/sentenceService";
import { useUserStore } from "~/stores/user";
import type { ContentVocabulary, VocabularyItem } from "~/types/vocabulary";
import { languageName } from "~/utils/languages";

const SAVED_STATUS = "saved";

export interface UseVocabularySavingReturn {
  /** The last save or removal failed (the bookmark went back to its state) */
  hasError: Ref<boolean>;
  /**
   * Saves the word to the flashcards (then writes it an example sentence) or
   * deletes its flashcard. Ignored while the same word is still being saved.
   */
  toggleSaved: (word: VocabularyItem, saved: boolean) => Promise<void>;
}

/** The fields a save or a removal changes on a word. */
type SavedState = Pick<VocabularyItem, "status" | "flashcardId">;

/**
 * Bookmarks of a content's vocabulary, like the mobile app: bookmarking a word
 * creates its flashcard in the "Saved" deck, then asks generate-sentence for
 * an example; un-bookmarking deletes the flashcard. The lists are updated at
 * once and put back if the request fails.
 *
 * @param vocabulary - Both lists of the content; replaced, not mutated, so a
 *   shallow ref (useAsyncData's data) re-renders
 * @param contentId - Id of the content the words belong to
 *
 * @example
 * const { toggleSaved } = useVocabularySaving(vocabulary, videoId)
 * <VocabularyList @toggle-saved="toggleSaved" />
 */
export function useVocabularySaving(
  vocabulary: Ref<ContentVocabulary | null | undefined>,
  contentId: Ref<number>,
): UseVocabularySavingReturn {
  const userStore = useUserStore();
  const hasError = ref(false);
  // Words with a request in flight: a second click would race the first one.
  // Keyed by list too: a personal word's id is a flashcard id, not a vocabulary one.
  const pendingKeys = new Set<string>();

  /** Applies `state` to the word in its list; null takes it out of the list. */
  function setWordState(word: VocabularyItem, state: SavedState | null) {
    if (!vocabulary.value) return;
    const listKey = word.isAddedByUser ? "personalVocabulary" : "mainVocabulary";
    const list = vocabulary.value[listKey];
    vocabulary.value = {
      ...vocabulary.value,
      [listKey]: state
        ? list.map((item) => (item.id === word.id ? { ...item, ...state } : item))
        : list.filter((item) => item.id !== word.id),
    };
  }

  /**
   * Replaces the copied example of a new flashcard by a generated one. Best
   * effort, as in the mobile app: the flashcard is already saved, and keeps
   * the vocabulary's example when the generation fails.
   */
  async function addExampleSentence(flashcardId: number, word: VocabularyItem) {
    const targetLanguageName = languageName(userStore.contentLanguage);
    const sourceLanguageName = languageName(userStore.nativeLanguage);
    if (!word.translation || !targetLanguageName || !sourceLanguageName) return;
    try {
      const example = await generateExampleSentence({
        word: word.text,
        translatedWord: word.translation,
        targetLanguageName,
        sourceLanguageName,
      });
      if (example) {
        await flashcardService.updateFlashcardExample(
          flashcardId,
          example.sentence,
          example.translation,
        );
      }
    } catch {
      // Nothing to undo or show: the flashcard exists with its first example.
    }
  }

  async function save(word: VocabularyItem) {
    setWordState(word, { status: SAVED_STATUS, flashcardId: undefined });
    try {
      const flashcardId = await flashcardService.saveFlashcard(word, contentId.value);
      setWordState(word, { status: SAVED_STATUS, flashcardId });
      void addExampleSentence(flashcardId, word);
    } catch {
      setWordState(word, { status: word.status, flashcardId: word.flashcardId });
      hasError.value = true;
    }
  }

  async function remove(word: VocabularyItem) {
    const { flashcardId } = word;
    if (flashcardId === undefined) return;
    setWordState(word, { status: null, flashcardId: undefined });
    try {
      await flashcardService.deleteFlashcard(flashcardId);
      // A word the user added only existed as this flashcard: it is gone.
      if (word.isAddedByUser) setWordState(word, null);
    } catch {
      setWordState(word, { status: word.status, flashcardId });
      hasError.value = true;
    }
  }

  async function toggleSaved(word: VocabularyItem, saved: boolean) {
    const key = `${word.isAddedByUser ? "personal" : "main"}-${word.id}`;
    if (pendingKeys.has(key)) return;
    pendingKeys.add(key);
    hasError.value = false;
    try {
      await (saved ? save(word) : remove(word));
    } finally {
      pendingKeys.delete(key);
    }
  }

  return { hasError, toggleSaved };
}
