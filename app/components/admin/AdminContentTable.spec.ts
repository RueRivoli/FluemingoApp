/**
 * @file Unit tests for AdminContentTable.
 *
 * Covers:
 * - Columns of each kind of content
 * - One row per item; placeholder rows while loading
 */
import { mount } from "@vue/test-utils";
import AdminContentTable from "./AdminContentTable.vue";

const ITEM = {
  id: 1, title: "Un", subtitle: null, imageUrl: null, level: null, category: "",
  status: null, publishedAt: null, isFree: null, duration: null,
};

function factory(props = {}) {
  return mount(AdminContentTable, {
    props: { items: [ITEM, { ...ITEM, id: 2 }], type: "videos", language: "fr", ...props },
    global: { stubs: { NuxtLink: true } },
  });
}
const columns = (wrapper: ReturnType<typeof factory>) =>
  wrapper.findAll('[data-testid="admin-table-column"]').map((column) => column.text());

describe("AdminContentTable", () => {
  it("adapts its columns to the kind of content", () => {
    expect(columns(factory())).toEqual([
      "ID", "Title", "Level", "Category", "Status", "On YouTube", "Duration",
    ]);
    expect(columns(factory({ type: "articles" }))).toEqual([
      "ID", "Title", "Level", "Themes", "Status", "Published", "Access",
    ]);
  });

  it("shows the items", () => {
    expect(factory().findAll('[data-testid="admin-content-row"]')).toHaveLength(2);
  });

  it("shows placeholders while loading", () => {
    const wrapper = factory({ loading: true });

    expect(wrapper.find('[data-testid="admin-content-row"]').exists()).toBe(false);
    expect(wrapper.findAll('[data-testid="admin-skeleton-row"]').length).toBeGreaterThan(0);
    expect(wrapper.get("table").attributes("aria-busy")).toBe("true");
  });
});
