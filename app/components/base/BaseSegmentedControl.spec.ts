/**
 * @file Unit tests for BaseSegmentedControl.
 *
 * Covers:
 * - Radio group named by its label, selected option checked
 * - v-model update when another option is chosen
 * - Selected option checked again when the parent refuses the change
 * - Muted track
 */
import { flushPromises, mount } from "@vue/test-utils";
import BaseSegmentedControl from "./BaseSegmentedControl.vue";

const OPTIONS = [
  { value: "form", label: "Form" },
  { value: "json", label: "JSON" },
];

function factory(props = {}) {
  return mount(BaseSegmentedControl, {
    props: { modelValue: "form", label: "View", options: OPTIONS, ...props },
  });
}

describe("BaseSegmentedControl", () => {
  it("is a radio group with the selected option checked", () => {
    const wrapper = factory();
    const inputs = wrapper.findAll<HTMLInputElement>('[data-testid="segmented-input"]');

    expect(wrapper.attributes()).toMatchObject({ role: "radiogroup", "aria-label": "View" });
    expect(inputs.map((input) => input.element.checked)).toEqual([true, false]);
  });

  it("emits the chosen option", async () => {
    const wrapper = factory();

    await wrapper.findAll('[data-testid="segmented-input"]')[1]?.setValue();

    expect(wrapper.emitted("update:modelValue")).toEqual([["json"]]);
  });

  it("goes back to the selected option when the parent refuses the change", async () => {
    // With a listener that does nothing, the model stays as the parent set it.
    const wrapper = factory({ "onUpdate:modelValue": jest.fn() });
    const inputs = wrapper.findAll<HTMLInputElement>('[data-testid="segmented-input"]');

    await inputs[1]?.setValue();
    await flushPromises();

    expect(inputs.map((input) => input.element.checked)).toEqual([true, false]);
  });

  it("can have a gray track", () => {
    expect(factory({ muted: true }).classes()).toContain("segmented--muted");
  });
});
