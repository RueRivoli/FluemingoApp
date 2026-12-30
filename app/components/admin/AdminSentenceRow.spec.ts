/**
 * @file Unit tests for AdminSentenceRow.
 *
 * Covers:
 * - Number, start, text; dash without a start
 * - Confidence, or the risk on the timestamps
 * - "To fix" on a problem
 * - Highlighted when the timeline shows it
 * - Emits select
 */
import { mount } from "@vue/test-utils";
import { sentenceEntry } from "~~/tests/fixtures/transcript";
import AdminSentenceRow from "./AdminSentenceRow.vue";

describe("AdminSentenceRow", () => {
  it("shows the sentence and opens it", async () => {
    const wrapper = mount(AdminSentenceRow, { props: { entry: sentenceEntry(12, { start: 3.4 }) } });

    await wrapper.trigger("click");

    expect(wrapper.text()).toContain("12");
    expect(wrapper.text()).toContain("3.4");
    expect(wrapper.text()).toContain("Bonjour à tous.");
    expect(wrapper.find('[data-testid="sentence-row-problem"]').exists()).toBe(false);
    expect(wrapper.emitted("select")).toHaveLength(1);
  });

  it("stands out when the timeline shows it", () => {
    const wrapper = mount(AdminSentenceRow, { props: { entry: sentenceEntry(1), current: true } });

    expect(wrapper.classes()).toContain("sentence-row--current");
  });

  it("shows a missing start and a problem", () => {
    const wrapper = mount(AdminSentenceRow, {
      props: { entry: sentenceEntry(1, { start: null }), problem: "Fix the start" },
    });

    expect(wrapper.text()).toContain("—");
    expect(wrapper.get('[data-testid="sentence-row-problem"]').attributes("title")).toBe("Fix the start");
  });

  it("shows the confidence, or the risk on the timestamps when given", async () => {
    const wrapper = mount(AdminSentenceRow, {
      props: { entry: sentenceEntry(1, { confidence: 0.5, checkTimeStamps: true }) },
    });
    expect(wrapper.text()).toContain("0.50");
    expect(wrapper.find('[data-testid="timestamp-badge"]').exists()).toBe(false);

    await wrapper.setProps({ riskLevel: "high" });
    expect(wrapper.text()).not.toContain("0.50");
    expect(wrapper.find('[data-testid="timestamp-badge"]').exists()).toBe(true);
  });
});
