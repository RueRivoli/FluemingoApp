/**
 * @file Unit tests for AdminPagination.
 *
 * Covers:
 * - Range of the page, cut at the total
 * - Next / previous, disabled at the ends
 */
import { mount } from "@vue/test-utils";
import AdminPagination from "./AdminPagination.vue";

function factory(page: number) {
  return mount(AdminPagination, { props: { page, pageSize: 20, total: 48 } });
}
const sel = (id: string) => `[data-testid="pagination-${id}"]`;

describe("AdminPagination", () => {
  it("shows the range of the page", () => {
    expect(factory(1).get(sel("range")).text()).toBe("1–20 of 48");
    expect(factory(3).get(sel("range")).text()).toBe("41–48 of 48");
  });

  it("changes page", async () => {
    const wrapper = factory(2);

    await wrapper.get(sel("next")).trigger("click");
    await wrapper.get(sel("previous")).trigger("click");

    expect(wrapper.emitted("update:page")).toEqual([[3], [2]]);
  });

  it("stops at both ends", () => {
    expect(factory(1).get(sel("previous")).attributes("disabled")).toBeDefined();
    expect(factory(3).get(sel("next")).attributes("disabled")).toBeDefined();
  });
});
