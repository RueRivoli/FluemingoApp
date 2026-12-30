/**
 * @file Unit tests for AdminSentenceJson.
 *
 * Covers:
 * - Shows the sentence as formatted JSON
 * - Valid text updates the sentence and is not reformatted while typing
 * - Invalid text only sets the error
 * - A change made elsewhere replaces the text
 * - Format and Copy
 */
import { mount } from "@vue/test-utils";
import { transcriptSentence } from "~~/tests/fixtures/transcript";
import type { TranscriptSentence } from "~/types/transcript";
import AdminSentenceJson from "./AdminSentenceJson.vue";

const SENTENCE = transcriptSentence();
const pretty = (value: object) => JSON.stringify(value, null, 2);

/** Mounts with a working v-model, as in the editor. */
function factory() {
  const wrapper = mount(AdminSentenceJson, {
    props: {
      modelValue: SENTENCE,
      error: null as string | null,
      "onUpdate:modelValue": (modelValue: TranscriptSentence) => wrapper.setProps({ modelValue }),
      "onUpdate:error": (error: string | null) => wrapper.setProps({ error }),
    },
  });
  return wrapper;
}
const sel = (id: string) => `[data-testid="${id}"]`;
const text = (wrapper: ReturnType<typeof factory>) =>
  wrapper.get<HTMLTextAreaElement>(sel("sentence-json")).element.value;

describe("AdminSentenceJson", () => {
  it("shows the sentence", () => {
    expect(text(factory())).toBe(pretty(SENTENCE));
  });

  it("updates the sentence without reformatting the text", async () => {
    const wrapper = factory();

    await wrapper.get(sel("sentence-json")).setValue('{"text":"Oui"}');

    expect(wrapper.props("modelValue")).toEqual({ text: "Oui" });
    expect(text(wrapper)).toBe('{"text":"Oui"}');

    await wrapper.get(sel("sentence-json-format")).trigger("click");
    expect(text(wrapper)).toBe(pretty({ text: "Oui" }));
  });

  it("keeps the last valid sentence while the text is invalid", async () => {
    const wrapper = factory();

    await wrapper.get(sel("sentence-json")).setValue("{");

    expect(wrapper.props("modelValue")).toEqual(SENTENCE);
    expect(wrapper.get(sel("sentence-json-status")).text()).toContain("Invalid JSON");
    expect(wrapper.get(sel("sentence-json-format")).attributes("disabled")).toBeDefined();
  });

  it("follows a change made elsewhere", async () => {
    const wrapper = factory();
    const moved = { ...SENTENCE, end: 3 };

    await wrapper.setProps({ modelValue: moved });

    expect(text(wrapper)).toBe(pretty(moved));
  });

  it("drops the invalid text when the changes are discarded", async () => {
    const wrapper = factory();
    await wrapper.get(sel("sentence-json")).setValue("{");

    await wrapper.setProps({ error: null });

    expect(text(wrapper)).toBe(pretty(SENTENCE));
  });

  it("copies the text", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

    await factory().get(sel("sentence-json-copy")).trigger("click");

    expect(writeText).toHaveBeenCalledWith(pretty(SENTENCE));
  });
});
