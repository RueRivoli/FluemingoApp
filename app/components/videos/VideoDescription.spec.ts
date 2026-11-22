/**
 * @file Unit tests for VideoDescription.
 *
 * Covers:
 * - Renders the description
 * - Short text: not clamped, no toggle
 * - Long text: clamped with a "More" toggle that expands to "Less" and back,
 *   aria-expanded following
 */
import { mount } from "@vue/test-utils";
import VideoDescription from "./VideoDescription.vue";

const SHORT_TEXT = "Follow Camille from her morning coffee to the banks of the Seine.";
const LONG_TEXT = "Clear French, spoken slowly, with subtitles to understand everything. ".repeat(3);

/** Mounts the lead with a short text; override per test. */
function factory(text = SHORT_TEXT) {
  return mount(VideoDescription, { props: { text } });
}

const sel = (id: string) => `[data-testid="${id}"]`;
const CLAMPED_CLASS = "video-description--clamped";

describe("VideoDescription", () => {
  describe("rendering", () => {
    it("shows the description", () => {
      expect(factory().get(sel("video-description-text")).text()).toBe(SHORT_TEXT);
    });
  });

  describe("short text", () => {
    it("shows it whole, without a toggle", () => {
      const wrapper = factory();

      expect(wrapper.get(sel("video-description-text")).classes()).not.toContain(CLAMPED_CLASS);
      expect(wrapper.find(sel("video-description-toggle")).exists()).toBe(false);
    });
  });

  describe("long text", () => {
    it("cuts it to two lines and offers More", () => {
      const wrapper = factory(LONG_TEXT);

      expect(wrapper.get(sel("video-description-text")).classes()).toContain(CLAMPED_CLASS);
      expect(wrapper.get(sel("video-description-toggle")).text()).toBe("More");
    });

    it("shows everything once More is clicked", async () => {
      const wrapper = factory(LONG_TEXT);

      await wrapper.get(sel("video-description-toggle")).trigger("click");

      expect(wrapper.get(sel("video-description-text")).classes()).not.toContain(CLAMPED_CLASS);
      expect(wrapper.get(sel("video-description-toggle")).text()).toBe("Less");
      expect(wrapper.get(sel("video-description-toggle")).attributes("aria-expanded")).toBe("true");
    });

    it("cuts it again when Less is clicked", async () => {
      const wrapper = factory(LONG_TEXT);
      const toggle = wrapper.get(sel("video-description-toggle"));

      await toggle.trigger("click");
      await toggle.trigger("click");

      expect(wrapper.get(sel("video-description-text")).classes()).toContain(CLAMPED_CLASS);
      expect(toggle.attributes("aria-expanded")).toBe("false");
    });
  });
});
