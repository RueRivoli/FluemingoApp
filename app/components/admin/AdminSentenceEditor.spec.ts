/**
 * @file Unit tests for AdminSentenceEditor.
 *
 * Covers:
 * - Number, duration and speaker
 * - Emits close, except while the JSON is invalid
 * - Hints: words to check, risk on the timestamps, according to the order
 * - Form by default, JSON on demand; stays on the JSON while it is invalid
 * - Translation languages: all but the one of the video
 */
import { mount } from "@vue/test-utils";
import { transcriptSentence } from "~~/tests/fixtures/transcript";
import AdminSentenceEditor from "./AdminSentenceEditor.vue";
import AdminSentenceForm from "./AdminSentenceForm.vue";

function factory(sentence = {}, props = {}) {
  return mount(AdminSentenceEditor, {
    props: {
      modelValue: transcriptSentence(sentence),
      jsonError: null,
      number: 25,
      order: "confidence",
      targetLanguage: "fr",
      currentTime: 0,
      ...props,
    },
  });
}
const sel = (id: string) => `[data-testid="${id}"]`;

describe("AdminSentenceEditor", () => {
  it("shows the sentence and its context", () => {
    const wrapper = factory({ start: 1, end: 3.5, speaker: 0 });

    expect(wrapper.text()).toContain("Sentence 25");
    expect(wrapper.get(sel("sentence-meta")).text()).toBe("2.5 s · Speaker 0");
    expect(wrapper.find(sel("sentence-hint")).exists()).toBe(false);
  });

  it("closes, except while the JSON is invalid", async () => {
    const wrapper = factory();
    const toggle = wrapper.get(sel("sentence-close"));

    await toggle.trigger("click");
    await wrapper.setProps({ jsonError: "Invalid JSON" });
    await toggle.trigger("click");

    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  describe("hints", () => {
    const sentence = { confidence: 0.5, wordsToCheck: ["pour", "elle"] };
    const risk = { score: 0.95, level: "high", reason: "too short for its words" };
    const texts = (order: string, level = "high") => {
      const wrapper = factory(sentence, { order, risk: { ...risk, level } });
      return [sel("sentence-hint"), sel("sentence-timestamp-hint")].map((hint) =>
        wrapper.find(hint).exists() ? wrapper.get(hint).text() : null,
      );
    };
    const WORDS = "Check “pour”, “elle”: the transcription is not sure.";
    const TIMES = "Check the start and the end: too short for its words.";

    it.each([
      ["confidence", "high", WORDS, null],
      ["timestamps", "high", null, TIMES],
      ["timestamps", "low", null, null],
      ["video", "high", WORDS, TIMES],
      ["video", "medium", WORDS, null],
    ])("in the %s order with a %s risk", (order, level, words, times) => {
      expect(texts(order, level)).toEqual([words, times]);
    });
  });

  it("does not translate into the language of the video", () => {
    const languages = factory().findComponent(AdminSentenceForm).props("languages");

    expect(languages).toContain("en");
    expect(languages).not.toContain("fr");
  });

  it("switches between the form and the JSON", async () => {
    const wrapper = factory();

    await wrapper.findAll(sel("segmented-input"))[1]?.setValue();
    expect(wrapper.find(sel("sentence-json")).exists()).toBe(true);

    await wrapper.setProps({ jsonError: "Invalid JSON" });
    await wrapper.findAll(sel("segmented-input"))[0]?.setValue();
    expect(wrapper.find(sel("sentence-json")).exists()).toBe(true);

    await wrapper.setProps({ jsonError: null });
    await wrapper.findAll(sel("segmented-input"))[0]?.trigger("change");
    expect(wrapper.findComponent(AdminSentenceForm).exists()).toBe(true);
  });
});
