/**
 * @file Unit tests for AdminTimestampBadge.
 *
 * Covers:
 * - Label and style of each level
 */
import { mount } from "@vue/test-utils";
import AdminTimestampBadge from "./AdminTimestampBadge.vue";

describe("AdminTimestampBadge", () => {
  it.each(["high", "medium", "low"] as const)("shows a %s risk", (level) => {
    const wrapper = mount(AdminTimestampBadge, { props: { level } });

    expect(wrapper.text()).toBe(`Timestamps: ${level} risk`);
    expect(wrapper.classes()).toContain(`timestamp-badge--${level}`);
  });
});
