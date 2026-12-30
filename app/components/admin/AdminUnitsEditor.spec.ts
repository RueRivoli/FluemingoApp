/**
 * @file Unit tests for AdminUnitsEditor.
 *
 * Covers:
 * - Chips: selected, to check, punctuation; selecting another unit
 * - Confidence of the selected unit: exact, minimum, none for punctuation
 * - Editing a field of the selected unit, in the shown language
 * - Split, merge, delete, and when they are disabled
 * - Mark as to be corrected: property added then removed, flag on the chip
 * - Adding a unit before, after, or to an empty list; it is selected and focused
 * - Warning for the units that are not in the sentence
 */
import { flushPromises, mount } from "@vue/test-utils";
import { transcriptSentence } from "~~/tests/fixtures/transcript";
import type { TranscriptUnit } from "~/types/transcript";
import AdminUnitsEditor from "./AdminUnitsEditor.vue";

const UNITS: TranscriptUnit[] = [
  { text: "J'ai", type: "verb", textEn: "I have" },
  { text: "besoin de", textEn: "need" },
  { text: ".", punctuation: true },
];

function factory(units = UNITS, text = "J'ai besoin de.") {
  return mount(AdminUnitsEditor, {
    props: {
      modelValue: units,
      sentence: transcriptSentence({ text, confidence: 0.54, wordsToCheck: ["besoin"] }),
      language: "en",
    },
  });
}
const sel = (id: string) => `[data-testid="${id}"]`;
const chips = (wrapper: ReturnType<typeof factory>) => wrapper.findAll(sel("unit-chip"));
const lastUnits = (wrapper: ReturnType<typeof factory>) =>
  wrapper.emitted("update:modelValue")?.at(-1)?.[0];

describe("AdminUnitsEditor", () => {
  it("shows the units, the first one open", () => {
    const wrapper = factory();

    expect(chips(wrapper).map((chip) => chip.text())).toEqual(["J'ai", "besoin de", "."]);
    expect(chips(wrapper)[0]?.attributes("aria-pressed")).toBe("true");
    expect(chips(wrapper)[1]?.classes()).toContain("unit-chip--check");
    expect(chips(wrapper)[2]?.classes()).toContain("unit-chip--punctuation");
    expect(wrapper.find(sel("units-missing")).exists()).toBe(false);
  });

  it("shows the confidence of the selected unit", async () => {
    const wrapper = factory();
    const confidence = () => wrapper.find(sel("unit-confidence"));
    expect(confidence().text()).toBe("Confidence ≥ 0.70");

    await chips(wrapper)[1]?.trigger("click");
    expect(confidence().text()).toBe("Confidence 0.54");
    expect(confidence().classes()).toContain("unit-confidence--low");

    await chips(wrapper)[2]?.trigger("click");
    expect(confidence().exists()).toBe(false);
  });

  it("edits the selected unit in the shown language", async () => {
    const wrapper = factory();

    await chips(wrapper)[1]?.trigger("click");
    await wrapper.get(`${sel("unit-translation")} input`).setValue("need of");

    expect(lastUnits(wrapper)).toEqual([
      UNITS[0],
      { text: "besoin de", textEn: "need of" },
      UNITS[2],
    ]);
  });

  it("splits a unit of several words", async () => {
    const wrapper = factory();
    expect(wrapper.get(sel("unit-split")).attributes("disabled")).toBeDefined();

    await chips(wrapper)[1]?.trigger("click");
    await wrapper.get(sel("unit-split")).trigger("click");

    expect(lastUnits(wrapper)).toEqual([UNITS[0], { text: "besoin" }, { text: "de" }, UNITS[2]]);
  });

  it("merges a unit with the next one, except the last", async () => {
    const wrapper = factory();

    await wrapper.get(sel("unit-merge")).trigger("click");
    expect(lastUnits(wrapper)).toEqual([
      { text: "J'ai besoin de", type: "verb", textEn: "I have need" },
      UNITS[2],
    ]);

    await chips(wrapper).at(-1)?.trigger("click");
    expect(wrapper.get(sel("unit-merge")).attributes("disabled")).toBeDefined();
  });

  it("deletes the last unit and selects the previous one", async () => {
    const wrapper = factory();

    await chips(wrapper)[2]?.trigger("click");
    await wrapper.get(sel("unit-delete")).trigger("click");
    await wrapper.setProps({ modelValue: lastUnits(wrapper) as TranscriptUnit[] });

    expect(chips(wrapper).map((chip) => chip.attributes("aria-pressed"))).toEqual(["false", "true"]);
  });

  it("warns about the units learners will not see", () => {
    const wrapper = factory([{ text: "absent" }]);

    expect(wrapper.get(sel("units-missing")).text()).toContain("absent");
  });

  it("marks a unit as to be corrected, and unmarks it", async () => {
    const wrapper = factory();
    const button = () => wrapper.get(sel("unit-to-correct"));
    expect(button().attributes("aria-pressed")).toBe("false");

    await button().trigger("click");
    expect(lastUnits(wrapper)).toEqual([{ ...UNITS[0], toCorrect: true }, UNITS[1], UNITS[2]]);

    await wrapper.setProps({ modelValue: lastUnits(wrapper) as TranscriptUnit[] });
    expect(button().attributes("aria-pressed")).toBe("true");
    expect(chips(wrapper)[0]?.find(sel("unit-chip-flag")).exists()).toBe(true);
    expect(wrapper.findAll(sel("unit-chip-flag"))).toHaveLength(1);

    await button().trigger("click");
    expect(lastUnits(wrapper)).toEqual(UNITS);
  });

  it.each([
    ["before", ["J'ai", "", "besoin de", "."], 1],
    ["after", ["J'ai", "besoin de", "", "."], 2],
  ])("adds a unit %s the selected one", async (side, texts, index) => {
    const wrapper = factory();
    await chips(wrapper)[1]?.trigger("click");

    await wrapper.get(sel(`unit-add-${side}`)).trigger("click");
    const added = lastUnits(wrapper) as TranscriptUnit[];
    await wrapper.setProps({ modelValue: added });

    expect(added.map((unit) => unit.text)).toEqual(texts);
    expect(chips(wrapper)[index]?.attributes("aria-pressed")).toBe("true");
  });

  it("puts the cursor in the text of the new unit", async () => {
    const wrapper = mount(AdminUnitsEditor, {
      attachTo: document.body,
      props: {
        modelValue: UNITS,
        sentence: transcriptSentence({ text: "J'ai besoin de." }),
        language: "en",
        "onUpdate:modelValue": (units: TranscriptUnit[]) => wrapper.setProps({ modelValue: units }),
      },
    });

    await wrapper.get(sel("unit-add-after")).trigger("click");
    await flushPromises();

    expect(document.activeElement).toBe(wrapper.get(`${sel("unit-text")} input`).element);
    wrapper.unmount();
  });

  it("only offers to add a unit when there is none", async () => {
    const wrapper = factory([]);
    expect(wrapper.find(sel("unit-panel")).exists()).toBe(false);

    await wrapper.get(sel("unit-add")).trigger("click");

    expect(lastUnits(wrapper)).toEqual([{ text: "J'ai besoin de." }]);
  });
});
