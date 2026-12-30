/**
 * @file Unit tests for AdminTranscriptEditor.
 *
 * Covers:
 * - Opens on the sentence to review first; message without a transcript
 * - Closing and opening the sentence: edits and focus kept, video sent back to it
 * - Copies the whole edited transcript, except with an error to fix
 * - Save: sends the edited transcript with the original, then "Saved"
 * - Conflict and other errors keep the edits
 * - Asks before leaving with unsaved changes
 */
import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { defineComponent } from "vue";
import { onBeforeRouteLeave } from "#imports";
import { transcriptContent } from "~~/tests/fixtures/transcript";
import * as adminContentService from "~/services/adminContentService";
import type { TranscriptContent } from "~/types/transcript";
import AdminTranscriptEditor from "./AdminTranscriptEditor.vue";
import AdminVideoPanel from "./AdminVideoPanel.vue";

jest.mock("~/services/adminContentService", () => {
  class TranscriptConflictError extends Error {}
  return { saveVideoContent: jest.fn(), TranscriptConflictError };
});
// Each editor listens to window: none may outlive its test.
enableAutoUnmount(afterEach);

const saveVideoContent = jest.mocked(adminContentService.saveVideoContent);

// The editor moves the video as soon as it opens.
const moveTo = jest.fn();
const VideoPlayerStub = defineComponent({
  setup(_props, { expose }) {
    expose({ moveTo });
    return () => null;
  },
});

function factory(content: TranscriptContent | null = transcriptContent()) {
  return mount(AdminTranscriptEditor, {
    attachTo: document.body,
    props: { video: { id: 68, title: "Paris", youtubeId: "abc", content }, language: "fr" },
    global: { stubs: { VideoPlayer: VideoPlayerStub, PageTitle: true, NuxtLink: true } },
  });
}
const sel = (id: string) => `[data-testid="${id}"]`;
const status = (wrapper: ReturnType<typeof factory>) => wrapper.get(sel("save-status")).text();

/** Moves the end of the open sentence, as a drag on the timeline does. */
async function moveEnd(wrapper: ReturnType<typeof factory>) {
  const third = wrapper.findAll(sel("sentence-row")).find((row) => row.text().startsWith("3"));
  await third?.trigger("click");
  wrapper.findComponent(AdminVideoPanel).vm.$emit("changeTimes", { start: 4, end: 4.8 });
  await flushPromises();
}

describe("AdminTranscriptEditor", () => {
  it("opens on the sentence to review first", () => {
    expect(factory().get(sel("sentence-editor")).attributes("aria-label")).toBe("Sentence 4");
  });

  it("says when there is no transcript", () => {
    expect(factory(null).get(sel("admin-message")).text()).toContain("No transcript yet");
  });

  it("closes the open sentence, then opens it again", async () => {
    const wrapper = factory();
    await moveEnd(wrapper);

    await wrapper.get(sel("sentence-close")).trigger("click");
    const row = wrapper.get(".sentence-row--current");
    expect(wrapper.find(sel("sentence-editor")).exists()).toBe(false);
    expect(document.activeElement).toBe(row.element);
    expect(status(wrapper)).toBe("1 unsaved change");

    moveTo.mockClear();
    await row.trigger("click");
    expect(wrapper.get(sel("sentence-editor")).attributes("aria-label")).toBe("Sentence 3");
    expect(document.activeElement).toBe(wrapper.get(sel("sentence-close")).element);
    expect(moveTo).toHaveBeenCalledWith(4);
  });

  it("copies the whole transcript with the changes not saved yet", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const wrapper = factory();
    await moveEnd(wrapper);

    await wrapper.get(sel("copy-transcript")).trigger("click");

    const copied = JSON.parse(writeText.mock.calls[0]?.[0]) as TranscriptContent;
    expect(copied.paragraphs[1]?.sentences[0]?.end).toBe(4.8);
    expect(copied.paragraphs).toHaveLength(transcriptContent().paragraphs.length);

    wrapper.findComponent(AdminVideoPanel).vm.$emit("changeTimes", { start: 4, end: 3 });
    await flushPromises();
    expect(wrapper.get(sel("copy-transcript")).attributes("disabled")).toBeDefined();
  });

  it("saves the edited transcript", async () => {
    saveVideoContent.mockResolvedValue();
    const wrapper = factory();
    await moveEnd(wrapper);
    expect(status(wrapper)).toBe("1 unsaved change");

    await wrapper.get(sel("save-submit")).trigger("click");
    await flushPromises();

    const [language, id, content, expected] = saveVideoContent.mock.calls[0] ?? [];
    expect([language, id]).toEqual(["fr", 68]);
    expect(content?.paragraphs[1]?.sentences[0]?.end).toBe(4.8);
    expect(expected).toEqual(transcriptContent());
    expect(status(wrapper)).toBe("Saved");
  });

  it.each([
    [new adminContentService.TranscriptConflictError(), "Someone changed this transcript"],
    [new Error("offline"), "could not be saved"],
  ])("keeps the edits when saving fails (%s)", async (error, message) => {
    saveVideoContent.mockRejectedValue(error);
    const wrapper = factory();
    await moveEnd(wrapper);

    await wrapper.get(sel("save-submit")).trigger("click");
    await flushPromises();

    expect(wrapper.get(sel("save-error")).text()).toContain(message);
    expect(status(wrapper)).toBe("1 unsaved change");
  });

  it("asks before leaving with unsaved changes only", async () => {
    const confirm = jest.spyOn(window, "confirm").mockReturnValue(false);
    const wrapper = factory();
    const leave = jest.mocked(onBeforeRouteLeave).mock.calls.at(-1)?.[0] as () => boolean;
    const unload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(leave()).toBe(true);
    expect(unload()).toBe(false);

    await moveEnd(wrapper);
    expect(leave()).toBe(false);
    expect(unload()).toBe(true);
    expect(confirm).toHaveBeenCalledTimes(1);

    wrapper.unmount();
    expect(unload()).toBe(false);
  });
});
