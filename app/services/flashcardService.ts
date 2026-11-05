import { useSupabase } from "~/composables/useSupabase";
import { languageTable } from "~/services/languageTables";
import { useUserStore } from "~/stores/user";
import type { Flashcard, VocabularyItem } from "~/types/vocabulary";
import {
  FLASHCARD_STATUSES,
  type FlashcardCounts,
  type FlashcardStatus,
} from "~/utils/flashcardDecks";

// Data access for the <language>_flashcards tables, picked from the user's
// target language by languageTable(). RLS restricts the rows to the signed-in
// user. Every function throws the Supabase error on failure.
const FLASHCARDS_TABLE = "flashcards";
// A word bookmarked from a content's vocabulary goes to the "Saved" deck.
const SAVED_STATUS: FlashcardStatus = "saved";

/** Maps a flashcard row to the VocabularyItem the app displays. */
export function flashcardToVocabularyItem(row: Flashcard): VocabularyItem {
  return {
    id: row.id,
    text: row.text ?? "",
    type: row.function,
    translation: row.text_translation,
    audioUrl: row.audio_url,
    exampleSentence: row.example,
    exampleTranslation: row.example_translation,
    basis: row.basis,
    note: null,
    properName: row.proper_name ?? false,
    flashcardId: row.id,
    status: row.status,
    isAddedByUser: row.vocabulary_id === null,
  };
}

/**
 * Counts the user's flashcards in each status (saved, difficult, training,
 * mastered), like the mobile app's deck list.
 * Uses HEAD count requests, so no rows are transferred.
 * @returns The count of every status; 0 for a status with no flashcard.
 */
export async function getFlashcardCounts(): Promise<FlashcardCounts> {
  const table = await languageTable(FLASHCARDS_TABLE);
  const supabase = useSupabase();
  const counts = await Promise.all(
    FLASHCARD_STATUSES.map(async (status): Promise<[FlashcardStatus, number]> => {
      const { count, error } = await supabase
        .from(table)
        .select("*", { count: "exact", head: true })
        .eq("status", status);
      if (error) throw error;
      return [status, count ?? 0];
    }),
  );
  return Object.fromEntries(counts) as FlashcardCounts;
}

/**
 * Loads the user's flashcards in one status (the words of a deck), most
 * recently added first.
 * @returns The words; an empty array when the deck is empty.
 */
export async function getFlashcardsByStatus(status: FlashcardStatus): Promise<VocabularyItem[]> {
  const { data, error } = await useSupabase()
    .from(await languageTable(FLASHCARDS_TABLE))
    .select("*")
    .eq("status", status)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;
  return (data as Flashcard[]).map(flashcardToVocabularyItem);
}

/**
 * Saves a word of a content to the user's "Saved" deck, like the mobile app:
 * a copy of the word, linked to its vocabulary row unless the user added it.
 * @param word - The word, from the content's vocabulary
 * @param contentId - Id of the content the word was saved from
 * @returns The id of the new flashcard
 */
export async function saveFlashcard(word: VocabularyItem, contentId: number): Promise<number> {
  const userId = useUserStore().user?.id;
  if (!userId) throw new Error("Sign in to save flashcards");
  const { data, error } = await useSupabase()
    .from(await languageTable(FLASHCARDS_TABLE))
    .insert({
      user_id: userId,
      content_id: contentId,
      // A word the user added has no vocabulary row: its id is a flashcard's.
      vocabulary_id: word.isAddedByUser ? null : word.id,
      status: SAVED_STATUS,
      text: word.text,
      function: word.type,
      text_translation: word.translation,
      basis: word.basis,
      proper_name: word.properName,
      example: word.exampleSentence,
      example_translation: word.exampleTranslation,
      audio_url: word.audioUrl,
    })
    .select("id")
    .single();
  if (error) throw error;
  return (data as Pick<Flashcard, "id">).id;
}

/** Replaces the example sentence of a flashcard and its translation. */
export async function updateFlashcardExample(
  id: number,
  example: string,
  exampleTranslation: string | null,
): Promise<void> {
  const { error } = await useSupabase()
    .from(await languageTable(FLASHCARDS_TABLE))
    .update({ example, example_translation: exampleTranslation })
    .eq("id", id);
  if (error) throw error;
}

/** Deletes one of the user's flashcards (RLS keeps other users' rows out of reach). */
export async function deleteFlashcard(id: number): Promise<void> {
  const { error } = await useSupabase()
    .from(await languageTable(FLASHCARDS_TABLE))
    .delete()
    .eq("id", id);
  if (error) throw error;
}
