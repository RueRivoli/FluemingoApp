/**
 * @file Unit tests for DraftBadge.
 *
 * Covers:
 * - Default label and custom label
 * - Decorative icon hidden from screen readers
 */
import { mount } from "@vue/test-utils";
import DraftBadge from "./DraftBadge.vue";

const sel = (id: string) => `[data-testid="${id}"]`;

describe("DraftBadge", () => {
  it("shows DRAFT by default", () => {
    expect(mount(DraftBadge).get(sel("draft-badge-label")).text()).toBe("DRAFT");
  });

  it("shows a custom label", () => {
    const wrapper = mount(DraftBadge, { props: { label: "BROUILLON" } });

    expect(wrapper.get(sel("draft-badge-label")).text()).toBe("BROUILLON");
  });

  it("hides the icon from screen readers", () => {
    expect(mount(DraftBadge).get(sel("draft-badge-icon")).attributes("aria-hidden")).toBe("true");
  });
});
