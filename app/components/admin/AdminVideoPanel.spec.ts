/**
 * @file Unit tests for AdminVideoPanel.
 *
 * Covers:
 * - Play: seeks to the sentence, pauses at its end; disabled without valid times
 * - Starts at the open sentence
 * - Opening another sentence moves the video to its start; an edit does not
 * - Loop and slow toggles
 * - Forwards the time of the video and the moved edges
 * - No timeline without a sentence
 */
import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { sentenceEntry } from "~~/tests/fixtures/transcript";
import AdminSentenceTimeline from "./AdminSentenceTimeline.vue";
import AdminVideoPanel from "./AdminVideoPanel.vue";

const player = { seekTo: jest.fn(), moveTo: jest.fn(), pause: jest.fn(), setPlaybackRate: jest.fn() };
const VideoPlayerStub = defineComponent({
  name: "VideoPlayer",
  emits: ["timeUpdate"],
  setup(_props, { expose }) {
    expose(player);
    return () => null;
  },
});

function factory(selected: ReturnType<typeof sentenceEntry> | null = sentenceEntry(1, { start: 3, end: 5 })) {
  return mount(AdminVideoPanel, {
    props: {
      video: { id: 68, title: "Paris", youtubeId: "abc", content: null },
      entries: selected ? [selected] : [],
      selected,
    },
    global: { stubs: { VideoPlayer: VideoPlayerStub } },
  });
}
const sel = (id: string) => `[data-testid="video-panel-${id}"]`;

describe("AdminVideoPanel", () => {
  it("plays the sentence only", async () => {
    const wrapper = factory();

    await wrapper.get(sel("play")).trigger("click");
    wrapper.findComponent(VideoPlayerStub).vm.$emit("timeUpdate", 5.1);

    expect(player.seekTo).toHaveBeenCalledWith(3);
    expect(player.pause).toHaveBeenCalled();
    expect(wrapper.emitted("timeUpdate")).toEqual([[5.1]]);
  });

  it("cannot play a sentence without valid times", () => {
    const wrapper = factory(sentenceEntry(1, { start: null }));

    expect(wrapper.get(sel("play")).attributes("disabled")).toBeDefined();
  });

  it("moves the video to the start of the sentence that is opened", async () => {
    const wrapper = factory();
    expect(player.moveTo.mock.calls).toEqual([[3]]);

    await wrapper.setProps({ selected: sentenceEntry(1, { start: 4, end: 5 }) });
    expect(player.moveTo).toHaveBeenCalledTimes(1);

    await wrapper.setProps({ selected: sentenceEntry(2, { start: 9, end: 12 }) });
    expect(player.moveTo).toHaveBeenLastCalledWith(9);
  });

  it("toggles the loop and the speed", async () => {
    const wrapper = factory();

    await wrapper.get(sel("loop")).trigger("click");
    await wrapper.get(sel("slow")).trigger("click");

    expect(wrapper.get(sel("loop")).attributes("aria-pressed")).toBe("true");
    expect(wrapper.get(sel("slow")).attributes("aria-pressed")).toBe("true");
    expect(player.setPlaybackRate).toHaveBeenCalledWith(0.5);
  });

  it("forwards the moved edges", () => {
    const wrapper = factory();

    wrapper.findComponent(AdminSentenceTimeline).vm.$emit("change", { start: 3, end: 6 });

    expect(wrapper.emitted("changeTimes")).toEqual([[{ start: 3, end: 6 }]]);
  });

  it("only shows the video without a sentence", () => {
    expect(factory(null).find(sel("play")).exists()).toBe(false);
  });
});
