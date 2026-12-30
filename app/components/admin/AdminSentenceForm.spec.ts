/**
 * @file Unit tests for AdminSentenceForm.
 *
 * Covers:
 * - Times: typed (comma accepted, empty = none), taken from the playhead
 * - Sentence, translation in the chosen language, units
 * - Problem shown and times marked invalid
 */
import { mount } from "@vue/test-utils";
import { transcriptSentence } from "~~/tests/fixtures/transcript";
import AdminSentenceForm from "./AdminSentenceForm.vue";
import AdminUnitsEditor from "./AdminUnitsEditor.vue";

const SENTENCE = transcriptSentence({ textEn: "Hello.", textEs: "Hola." });

function factory(props = {}) {
  return mount(AdminSentenceForm, {
    props: {
      modelValue: SENTENCE,
      language: "en",
      languages: ["en", "es"],
      targetLanguage: "fr",
      currentTime: 12.3456,
      ...props,
    },
  });
}
const sel = (id: string) => `[data-testid="${id}"]`;
const input = (id: string) => `${sel(id)} [data-testid="text-field-input"]`;
const last = (wrapper: ReturnType<typeof factory>) => wrapper.emitted("update:modelValue")?.at(-1)?.[0];

describe("AdminSentenceForm", () => {
  it.each([
    ["1.5", 1.5],
    ["1,5", 1.5],
    ["", null],
    ["abc", null],
  ])("reads the time %j as %s", async (typed, start) => {
    const wrapper = factory();

    await wrapper.get(input("sentence-start")).setValue(typed);

    expect(last(wrapper)).toEqual({ ...SENTENCE, start });
  });

  it("takes the time of the video", async () => {
    const wrapper = factory();

    await wrapper.get(sel("sentence-end-playhead")).trigger("click");

    expect(last(wrapper)).toEqual({ ...SENTENCE, end: 12.35 });
  });

  it("edits the sentence and its translation", async () => {
    const wrapper = factory({ language: "es" });
    expect(wrapper.get<HTMLTextAreaElement>(input("sentence-translation")).element.value).toBe("Hola.");

    await wrapper.get(input("sentence-text")).setValue("Salut.");
    expect(last(wrapper)).toEqual({ ...SENTENCE, text: "Salut." });

    await wrapper.get(input("sentence-translation")).setValue("Buenas.");
    expect(last(wrapper)).toEqual({ ...SENTENCE, text: "Salut.", textEs: "Buenas." });
  });

  it("changes the language of the translations", async () => {
    const wrapper = factory();

    await wrapper.get(sel("base-select")).setValue("es");

    expect(wrapper.emitted("update:language")).toEqual([["es"]]);
  });

  it("edits the units", async () => {
    const wrapper = factory();

    await wrapper.findComponent(AdminUnitsEditor).setValue([{ text: "Bonjour" }]);

    expect(last(wrapper)).toEqual({ ...SENTENCE, units: [{ text: "Bonjour" }] });
  });

  it("shows what must be fixed", () => {
    const wrapper = factory({
      modelValue: { ...SENTENCE, start: 5, end: 4 },
      problem: "The end must be after the start.",
    });

    expect(wrapper.get(sel("sentence-problem")).attributes("role")).toBe("alert");
    expect(wrapper.get(input("sentence-end")).attributes("aria-invalid")).toBe("true");
  });

  it("does not blame the times for another problem", () => {
    const wrapper = factory({ problem: "Unit 1 has no text." });

    expect(wrapper.get(input("sentence-end")).attributes("aria-invalid")).toBe("false");
  });
});
