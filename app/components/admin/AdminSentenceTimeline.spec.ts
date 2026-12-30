/**
 * @file Unit tests for AdminSentenceTimeline.
 *
 * Covers:
 * - Neighbours in range, playhead in range only
 * - Message without valid times; last valid times kept while a wrong one is typed
 * - Edges moved with the arrow keys and by dragging
 */
import { mount } from "@vue/test-utils";
import { sentenceEntry } from "~~/tests/fixtures/transcript";
import AdminSentenceTimeline from "./AdminSentenceTimeline.vue";

const ENTRIES = [
  sentenceEntry(1, { start: 8, end: 10 }),
  sentenceEntry(2, { start: 10, end: 14 }),
  sentenceEntry(3, { start: 60, end: 62 }),
];

function factory(props = {}) {
  return mount(AdminSentenceTimeline, {
    props: { entries: ENTRIES, selectedKey: "0-1", currentTime: 11, ...props },
  });
}
const sel = (id: string) => `[data-testid="${id}"]`;

/** jsdom has no PointerEvent: a mouse event with a pointer id is enough. */
function pointer(type: string, clientX: number) {
  return Object.assign(new MouseEvent(type, { clientX, bubbles: true }), { pointerId: 1 });
}

describe("AdminSentenceTimeline", () => {
  it("shows the neighbours and the playhead", async () => {
    const wrapper = factory();

    expect(wrapper.findAll(sel("timeline-block")).map((block) => block.text())).toEqual(["1"]);
    expect(wrapper.find(sel("timeline-playhead")).exists()).toBe(true);

    await wrapper.setProps({ currentTime: 50 });
    expect(wrapper.find(sel("timeline-playhead")).exists()).toBe(false);
  });

  it("says when the sentence has no valid times", () => {
    const entries = [sentenceEntry(1, { start: null })];

    expect(factory({ entries, selectedKey: "0-0" }).find(sel("timeline-empty")).exists()).toBe(true);
  });

  it("keeps the last valid times while a wrong one is typed", async () => {
    const wrapper = factory();

    await wrapper.setProps({ entries: [ENTRIES[0], sentenceEntry(2, { start: 10, end: 9 })] });

    expect(wrapper.get(sel("timeline-end")).attributes("aria-valuenow")).toBe("14");
  });

  it("moves an edge with the arrow keys", async () => {
    const wrapper = factory();

    await wrapper.get(sel("timeline-start")).trigger("keydown", { key: "ArrowLeft" });
    await wrapper.get(sel("timeline-end")).trigger("keydown", { key: "ArrowUp" });
    await wrapper.get(sel("timeline-end")).trigger("keydown", { key: "Tab" });

    expect(wrapper.emitted("change")).toEqual([[{ start: 9.9, end: 14 }], [{ start: 10, end: 14.1 }]]);
  });

  it("moves an edge by dragging it", async () => {
    const wrapper = factory();
    const handle = wrapper.get<HTMLElement>(sel("timeline-end")).element;
    handle.setPointerCapture = jest.fn();
    // Range 8–16 s over 800 px: 100 px per second.
    jest
      .spyOn(wrapper.get(sel("timeline")).element, "getBoundingClientRect")
      .mockReturnValue({ left: 0, width: 800 } as DOMRect);

    handle.dispatchEvent(pointer("pointermove", 100));
    handle.dispatchEvent(pointer("pointerdown", 600));
    handle.dispatchEvent(pointer("pointermove", 500));
    handle.dispatchEvent(pointer("pointerup", 500));
    handle.dispatchEvent(pointer("pointermove", 700));

    expect(wrapper.emitted("change")).toEqual([[{ start: 10, end: 13 }]]);
  });
});
