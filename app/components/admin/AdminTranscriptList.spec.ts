/**
 * @file Unit tests for AdminTranscriptList.
 *
 * Covers:
 * - Summary, with and without confidences
 * - The open sentence is replaced by the slot, in place
 * - Collapsed: the selected sentence is a highlighted row
 * - Rows show the risk on the timestamps in that order only
 * - Emits select and the order
 */
import { mount } from "@vue/test-utils";
import { transcriptContent, sentenceEntry } from "~~/tests/fixtures/transcript";
import { timestampRisks } from "~/utils/timestampRisk";
import { listSentences } from "~/utils/transcriptOrder";
import AdminTranscriptList from "./AdminTranscriptList.vue";

function factory({ entries = listSentences(transcriptContent()), ...props } = {}) {
  return mount(AdminTranscriptList, {
    props: {
      entries,
      risks: timestampRisks(entries),
      order: "video",
      selectedKey: "0-1",
      problems: new Map([["1-0", "Fix it"]]),
      ...props,
    },
    slots: { default: '<div data-testid="open">Open</div>' },
  });
}
const sel = (id: string) => `[data-testid="${id}"]`;

describe("AdminTranscriptList", () => {
  it("sums up what to review", () => {
    expect(factory().get(sel("transcript-summary")).text()).toBe(
      "4 sentences · 2 under 0.7 · 1 timestamp issue",
    );
    expect(factory({ entries: [sentenceEntry(1)] }).get(sel("transcript-summary")).text()).toBe(
      "1 sentence · no confidence in this transcript · 0 timestamp issues",
    );
  });

  it("shows the open sentence in its place", () => {
    const ids = factory()
      .findAll(`${sel("sentence-row")}, ${sel("open")}`)
      .map((node) => node.attributes("data-testid"));

    expect(ids).toEqual(["sentence-row", "open", "sentence-row", "sentence-row"]);
  });

  it("shows the selected sentence as a row when collapsed", () => {
    const wrapper = factory({ collapsed: true } as object);

    expect(wrapper.find(sel("open")).exists()).toBe(false);
    expect(
      wrapper.findAll(sel("sentence-row")).map((row) => row.classes("sentence-row--current")),
    ).toEqual([false, true, false, false]);
  });

  it("marks the sentence to fix", () => {
    expect(factory().findAll(sel("sentence-row"))[1]?.find(sel("sentence-row-problem")).exists()).toBe(true);
  });

  it("shows the risk on the timestamps in that order only", () => {
    const badges = (order: string) => factory({ order } as object).findAll(sel("timestamp-badge"));

    expect(badges("timestamps")).toHaveLength(3);
    expect(badges("confidence")).toHaveLength(0);
  });

  it("opens another sentence and changes the order", async () => {
    const wrapper = factory();

    await wrapper.findAll(sel("sentence-row"))[2]?.trigger("click");
    await wrapper.findAll(sel("segmented-input"))[0]?.setValue();

    expect(wrapper.emitted("select")).toEqual([["1-1"]]);
    expect(wrapper.emitted("update:order")).toEqual([["confidence"]]);
  });
});
