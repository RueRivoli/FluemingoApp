/** The part of SpeechSynthesisVoice the choice depends on. */
export interface SpeechVoiceInfo {
  lang: string;
  localService: boolean;
}

/** "fr_FR" / "FR-fr" → "fr-fr": browsers do not agree on the separator or case. */
function normalizeLang(lang: string): string {
  return lang.replace("_", "-").toLowerCase();
}

/**
 * Picks the voice to read a text in the given language, or null to let the
 * browser choose. Voices installed on the device come first: network voices
 * (e.g. Chrome's "Google français") ignore the utterance rate, so the slow
 * reading would sound like the normal one. An exact locale ("fr-FR") beats
 * the same language from another region ("fr-CA").
 *
 * @example
 * pickSpeechVoice(speechSynthesis.getVoices(), "fr-FR") // → the "Thomas" voice
 */
export function pickSpeechVoice<T extends SpeechVoiceInfo>(
  voices: readonly T[],
  language: string,
): T | null {
  const wanted = normalizeLang(language);
  const [base] = wanted.split("-");
  const exact = voices.filter((voice) => normalizeLang(voice.lang) === wanted);
  const sameLanguage = voices.filter((voice) => normalizeLang(voice.lang).split("-")[0] === base);

  return (
    exact.find((voice) => voice.localService) ??
    sameLanguage.find((voice) => voice.localService) ??
    exact[0] ??
    sameLanguage[0] ??
    null
  );
}
