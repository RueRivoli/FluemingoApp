/**
 * @file Unit tests for VideoPageMeta.
 *
 * Covers:
 * - Full row in order: level, category, themes, divider, channel
 * - No length, subtitles or speech rate chips
 * - DRAFT badge first, only on drafts, even without other facts
 * - Unknown facts are left out
 * - Divider only between the channel and chips
 * - Nothing rendered when the video has no channel and no chips
 */
import { mount } from "@vue/test-utils";
import { videoInfo } from "~~/tests/fixtures/video";
import VideoPageMeta from "./VideoPageMeta.vue";

/** Mounts the row for a bare video (category SlowFrench); override per test. */
function factory(video: Parameters<typeof videoInfo>[0] = {}) {
  return mount(VideoPageMeta, {
    props: { video: videoInfo(video) },
    global: {
      // NuxtImg is a Nuxt global, not registered in Jest: render a plain <img>.
      stubs: { NuxtImg: { props: ["src"], template: '<img :src="src" v-bind="$attrs" />' } },
    },
  });
}

const sel = (id: string) => `[data-testid="${id}"]`;

const FULL_VIDEO = {
  channel: "Slow French Café",
  level: "B1",
  themes: [
    { id: "art", label: "Art", icon: "fa-solid fa-palette" },
    { id: "travel", label: "Travel" },
  ],
  duration: 860,
  subtitles: "native",
  speechRate: "slow",
} as const;

describe("VideoPageMeta", () => {
  describe("full row", () => {
    it("shows the channel name", () => {
      expect(factory(FULL_VIDEO).get(sel("video-channel-name")).text()).toBe("Slow French Café");
    });

    it("shows the level and the category", () => {
      const wrapper = factory(FULL_VIDEO);

      expect(wrapper.get(sel("level-chip")).text()).toBe("B1");
      expect(wrapper.get(sel("content-category-chip")).text()).toBe("Slow French");
    });

    it("shows the themes", () => {
      const labels = factory(FULL_VIDEO).findAll(sel("theme-chip")).map((chip) => chip.text());

      expect(labels).toEqual(["Art", "Travel"]);
    });

    it("does not show the length, subtitles or speech rate chips", () => {
      expect(factory(FULL_VIDEO).find(sel("video-meta-chip")).exists()).toBe(false);
    });

    it("puts the chips first and the channel last", () => {
      const parts = factory(FULL_VIDEO)
        .get(sel("video-page-meta"))
        .element.children;
      const testIds = Array.from(parts, (part) => part.getAttribute("data-testid"));

      expect(testIds).toEqual([
        "level-chip",
        "content-category-chip",
        "theme-chip",
        "theme-chip",
        "video-page-meta-divider",
        "video-channel",
      ]);
    });

    it("separates the channel from the chips with a divider", () => {
      expect(factory(FULL_VIDEO).find(sel("video-page-meta-divider")).exists()).toBe(true);
    });
  });

  describe("draft", () => {
    it("shows the DRAFT badge first", () => {
      const row = factory({ ...FULL_VIDEO, isDraft: true }).get(sel("video-page-meta"));

      expect(row.element.firstElementChild?.getAttribute("data-testid")).toBe("draft-badge");
    });

    it("shows the DRAFT badge even without any other fact", () => {
      expect(factory({ category: null, isDraft: true }).find(sel("draft-badge")).exists()).toBe(true);
    });

    it("shows no badge on a published video", () => {
      expect(factory(FULL_VIDEO).find(sel("draft-badge")).exists()).toBe(false);
    });
  });

  describe("missing facts", () => {
    it("leaves out the unknown chips", () => {
      const wrapper = factory({ level: "B1", category: null });

      expect(wrapper.find(sel("level-chip")).exists()).toBe(true);
      expect(wrapper.find(sel("content-category-chip")).exists()).toBe(false);
    });

    it("hides the divider when there is no channel", () => {
      expect(factory({ level: "B1" }).find(sel("video-page-meta-divider")).exists()).toBe(false);
    });

    it("hides the divider when the channel has no chips before it", () => {
      const wrapper = factory({ channel: "Slow French Café", category: null });

      expect(wrapper.find(sel("video-page-meta-divider")).exists()).toBe(false);
    });

    it("renders nothing without a channel, level or category", () => {
      // Length, subtitles and speech rate alone are not shown.
      const wrapper = factory({ category: null, duration: 860, subtitles: "native" });

      expect(wrapper.find(sel("video-page-meta")).exists()).toBe(false);
    });
  });
});
