/**
 * @file Unit tests for ContentPublicationBadge.
 *
 * Covers:
 * - Label and style of each status
 * - Drafts use DraftBadge
 */
import { mount } from "@vue/test-utils";
import DraftBadge from "~/components/DraftBadge.vue";
import ContentPublicationBadge from "./ContentPublicationBadge.vue";

describe("ContentPublicationBadge", () => {
  it.each([
    ["published", "Published"],
    ["archived", "Archived"],
    ["unavailable", "Unavailable"],
  ] as const)("shows %s", (status, label) => {
    const wrapper = mount(ContentPublicationBadge, { props: { status } });

    expect(wrapper.text()).toBe(label);
    expect(wrapper.classes()).toContain(`publication-badge--${status}`);
  });

  it("reuses the badge of the content cards for a draft", () => {
    const wrapper = mount(ContentPublicationBadge, { props: { status: "draft" } });

    expect(wrapper.findComponent(DraftBadge).exists()).toBe(true);
  });
});
