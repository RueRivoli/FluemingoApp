/**
 * @file Unit tests for AdminConfidenceBadge.
 *
 * Covers:
 * - Normal and low confidence, detailed label
 * - Nothing when the confidence is unknown
 */
import { mount } from "@vue/test-utils";
import { transcriptSentence } from "~~/tests/fixtures/transcript";
import AdminConfidenceBadge from "./AdminConfidenceBadge.vue";

function badge(sentence: object, detailed = false) {
  return mount(AdminConfidenceBadge, {
    props: { sentence: transcriptSentence(sentence), detailed },
  }).find('[data-testid="confidence-badge"]');
}

describe("AdminConfidenceBadge", () => {
  it("shows the confidence", () => {
    expect(badge({ confidence: 0.9 }).text()).toBe("0.90");
    expect(badge({ confidence: 0.9 }, true).text()).toBe("Confidence 0.90");
    expect(badge({ confidence: 0.41 }).classes()).toContain("confidence-badge--low");
  });

  it("is absent without a confidence", () => {
    expect(badge({}).exists()).toBe(false);
  });
});
