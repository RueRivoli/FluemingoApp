/**
 * @file Unit tests for BaseSelect.
 *
 * Covers:
 * - Label, options and selected value
 * - v-model update
 */
import { mount } from "@vue/test-utils";
import BaseSelect from "./BaseSelect.vue";

function factory() {
  return mount(BaseSelect, {
    props: {
      modelValue: "",
      label: "Status",
      options: [
        { value: "", label: "All" },
        { value: "draft", label: "Draft" },
      ],
    },
  });
}

describe("BaseSelect", () => {
  it("shows its label and options", () => {
    const wrapper = factory();

    expect(wrapper.text()).toContain("Status:");
    expect(wrapper.findAll("option").map((option) => option.text())).toEqual(["All", "Draft"]);
    expect(wrapper.get<HTMLSelectElement>("select").element.value).toBe("");
  });

  it("emits the chosen value", async () => {
    const wrapper = factory();

    await wrapper.get('[data-testid="base-select"]').setValue("draft");

    expect(wrapper.emitted("update:modelValue")).toEqual([["draft"]]);
  });
});
