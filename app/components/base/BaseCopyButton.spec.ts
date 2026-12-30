/**
 * @file Unit tests for BaseCopyButton.
 *
 * Covers:
 * - Copies the text, says "Copied", then shows its label again
 * - Says when the browser refuses
 * - Disabled: copies nothing
 */
import { flushPromises, mount } from "@vue/test-utils";
import BaseCopyButton from "./BaseCopyButton.vue";

const writeText = jest.fn();
Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

const factory = (props = {}) =>
  mount(BaseCopyButton, { props: { getText: () => "text", ...props }, slots: { default: "Copy" } });

describe("BaseCopyButton", () => {
  beforeEach(() => jest.useFakeTimers({ doNotFake: ["setImmediate", "nextTick"] }));
  afterEach(() => jest.useRealTimers());

  it("copies the text and says so for a moment", async () => {
    writeText.mockResolvedValueOnce(undefined);
    const wrapper = factory();

    await wrapper.trigger("click");
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith("text");
    expect(wrapper.text()).toBe("Copied");

    jest.runAllTimers();
    await flushPromises();
    expect(wrapper.text()).toBe("Copy");
  });

  it("says when the browser refuses", async () => {
    writeText.mockRejectedValueOnce(new Error("denied"));
    const wrapper = factory();

    await wrapper.trigger("click");
    await flushPromises();

    expect(wrapper.text()).toBe("Copy failed");
  });

  it("does nothing when disabled", async () => {
    writeText.mockClear();

    await factory({ disabled: true }).trigger("click");

    expect(writeText).not.toHaveBeenCalled();
  });
});
