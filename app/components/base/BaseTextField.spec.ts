/**
 * @file Unit tests for BaseTextField.
 *
 * Covers:
 * - Label and value, textarea with `multiline`
 * - v-model update while typing, only on change with `lazy`
 * - aria-invalid
 */
import { mount } from "@vue/test-utils";
import BaseTextField from "./BaseTextField.vue";

const INPUT = '[data-testid="text-field-input"]';

function factory(props = {}) {
  return mount(BaseTextField, { props: { modelValue: "Oui", label: "Text", ...props } });
}

describe("BaseTextField", () => {
  it("shows its label and value", () => {
    const wrapper = factory();

    expect(wrapper.text()).toBe("Text");
    expect(wrapper.get<HTMLInputElement>(INPUT).element.value).toBe("Oui");
  });

  it("is a textarea when multiline", () => {
    expect(factory({ multiline: true }).find("textarea").exists()).toBe(true);
  });

  it("emits while typing", async () => {
    const wrapper = factory();

    await wrapper.get(INPUT).setValue("Non");

    expect(wrapper.emitted("update:modelValue")).toEqual([["Non"]]);
  });

  it("waits for the change event when lazy", async () => {
    const wrapper = factory({ lazy: true });
    const input = wrapper.get<HTMLInputElement>(INPUT);
    input.element.value = "Non";

    await input.trigger("input");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();

    await input.trigger("change");
    expect(wrapper.emitted("update:modelValue")).toEqual([["Non"]]);
  });

  it("is marked invalid", () => {
    expect(factory({ invalid: true }).get(INPUT).attributes("aria-invalid")).toBe("true");
  });
});
