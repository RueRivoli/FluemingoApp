/**
 * @file Unit tests for BaseSmallButton.
 *
 * Covers:
 * - Slot, click event, disabled
 * - aria-pressed only for a toggle
 */
import { mount } from "@vue/test-utils";
import BaseSmallButton from "./BaseSmallButton.vue";

function factory(props = {}) {
  return mount(BaseSmallButton, { props, slots: { default: "Loop" } });
}

describe("BaseSmallButton", () => {
  it("shows its content and emits click", async () => {
    const wrapper = factory();

    await wrapper.trigger("click");

    expect(wrapper.text()).toBe("Loop");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("does not emit when disabled", async () => {
    const wrapper = factory({ disabled: true });

    await wrapper.trigger("click");

    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("only announces a pressed state for a toggle", () => {
    expect(factory().attributes("aria-pressed")).toBeUndefined();
    expect(factory({ pressed: false }).attributes("aria-pressed")).toBe("false");
    expect(factory({ pressed: true }).attributes("aria-pressed")).toBe("true");
  });
});
