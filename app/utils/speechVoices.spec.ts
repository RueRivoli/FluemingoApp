/**
 * @file Unit tests for pickSpeechVoice.
 *
 * Covers:
 * - Local voices preferred over network ones (network voices ignore the rate)
 * - Exact locale preferred, then the same language from another region
 * - Separator and case of the locale ignored
 * - Network voice as a last resort; null when no voice speaks the language
 */
import { pickSpeechVoice, type SpeechVoiceInfo } from "./speechVoices";

const voice = (name: string, lang: string, localService: boolean) => ({ name, lang, localService });

const GOOGLE_FR = voice("Google français", "fr-FR", false);
const THOMAS = voice("Thomas", "fr-FR", true);
const AMELIE = voice("Amélie", "fr-CA", true);
const SAMANTHA = voice("Samantha", "en-US", true);

const pick = (voices: (SpeechVoiceInfo & { name: string })[], language = "fr-FR") =>
  pickSpeechVoice(voices, language)?.name ?? null;

describe("pickSpeechVoice", () => {
  it("prefers a local voice of the exact locale over a network one", () => {
    expect(pick([GOOGLE_FR, AMELIE, THOMAS])).toBe("Thomas");
  });

  it("prefers a local voice of another region over a network voice", () => {
    expect(pick([GOOGLE_FR, AMELIE, SAMANTHA])).toBe("Amélie");
  });

  it("ignores the separator and the case of the locale", () => {
    expect(pick([voice("Thomas", "FR_fr", true)])).toBe("Thomas");
  });

  it("falls back to a network voice when it is the only one", () => {
    expect(pick([GOOGLE_FR, SAMANTHA])).toBe("Google français");
  });

  it("returns null when no voice speaks the language", () => {
    expect(pick([SAMANTHA])).toBeNull();
    expect(pick([])).toBeNull();
  });
});
