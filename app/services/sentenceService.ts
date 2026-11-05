import { useSupabase } from "~/composables/useSupabase";

// Example sentences are written by Claude through a Supabase Edge Function
// (the same one as the mobile app): the Anthropic key must stay server-side.
const GENERATE_SENTENCE_FUNCTION = "generate-sentence";

/** What the example of a flashcard is generated from. */
export interface ExampleSentenceRequest {
  /** Word or expression in the learned language */
  word: string;
  /** Its translation, so the sentence uses that meaning */
  translatedWord: string;
  /** English name of the learned language, e.g. "French" */
  targetLanguageName: string;
  /** English name of the user's language, e.g. "English" */
  sourceLanguageName: string;
}

/** A sentence using the word, and its translation in the user's language. */
export interface ExampleSentence {
  sentence: string;
  translation: string | null;
}

interface GenerateSentenceResponse {
  sentence?: string | null;
  translation?: string | null;
}

/**
 * Writes a short sentence using a word in the given meaning, translated in the
 * user's language.
 * @returns The sentence, or null when the function returned none
 */
export async function generateExampleSentence(
  request: ExampleSentenceRequest,
): Promise<ExampleSentence | null> {
  const { data, error } = await useSupabase().functions.invoke<GenerateSentenceResponse>(
    GENERATE_SENTENCE_FUNCTION,
    {
      body: {
        word: request.word,
        translated_word: request.translatedWord,
        target_language_name: request.targetLanguageName,
        source_language_name: request.sourceLanguageName,
      },
    },
  );
  if (error) throw error;
  const sentence = data?.sentence?.trim();
  if (!sentence) return null;
  return { sentence, translation: data?.translation?.trim() || null };
}
