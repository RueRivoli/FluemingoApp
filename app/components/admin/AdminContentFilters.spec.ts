/**
 * @file Unit tests for AdminContentFilters.
 *
 * Covers:
 * - Search text and its placeholder per kind of content
 * - Statuses of the kind; "All" emitted as null
 * - Level; "All" emitted as null
 */
import { mount } from "@vue/test-utils";
import AdminContentFilters from "./AdminContentFilters.vue";

function factory(props = {}) {
  return mount(AdminContentFilters, {
    props: { type: "videos", search: "", status: null, level: null, ...props },
  });
}
const selects = (wrapper: ReturnType<typeof factory>) =>
  wrapper.findAll('[data-testid="base-select"]');

describe("AdminContentFilters", () => {
  it("emits the search", async () => {
    const wrapper = factory();
    const search = wrapper.get('[data-testid="admin-search"]');

    await search.setValue("paris");

    expect(search.attributes("placeholder")).toBe("Search by title or channel");
    expect(wrapper.emitted("update:search")).toEqual([["paris"]]);
  });

  it("offers the statuses of the kind of content", async () => {
    const wrapper = factory({ status: "draft" });

    expect(selects(wrapper)[0]?.text()).toContain("Unavailable");
    expect(selects(wrapper)[0]?.text()).not.toContain("Archived");

    await selects(wrapper)[0]?.setValue("published");
    await selects(wrapper)[0]?.setValue("");
    expect(wrapper.emitted("update:status")).toEqual([["published"], [null]]);
  });

  it("emits the level", async () => {
    const wrapper = factory({ level: "A1" });

    await selects(wrapper)[1]?.setValue("B2");
    await selects(wrapper)[1]?.setValue("All");

    expect(wrapper.emitted("update:level")).toEqual([["B2"], [null]]);
  });
});
