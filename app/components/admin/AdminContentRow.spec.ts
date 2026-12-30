/**
 * @file Unit tests for AdminContentRow.
 *
 * Covers:
 * - Video: link to its editor, duration
 * - Article: no link, Free / Premium
 * - Dashes for the missing values
 */
import { mount } from "@vue/test-utils";
import type { AdminContentItem } from "~/types/admin";
import AdminContentRow from "./AdminContentRow.vue";

const ITEM: AdminContentItem = {
  id: 68,
  title: "Paris",
  subtitle: "Slow French",
  imageUrl: null,
  level: "A2",
  category: "Slow French",
  status: "published",
  publishedAt: "2026-10-07T12:00:00Z",
  isFree: null,
  duration: 540,
};

function factory(item: Partial<AdminContentItem> = {}, type = "videos") {
  return mount(AdminContentRow, {
    props: { item: { ...ITEM, ...item }, type: type as "videos", language: "fr" },
    global: { stubs: { NuxtLink: { props: ["to"], template: '<a :href="to"><slot /></a>' } } },
  });
}

describe("AdminContentRow", () => {
  it("links a video to its editor", () => {
    const wrapper = factory();

    expect(wrapper.get('[data-testid="admin-content-link"]').attributes("href")).toBe(
      "/admin/videos/68?lang=fr",
    );
    expect(wrapper.get('[data-testid="admin-content-last"]').text()).toBe("09:00");
    expect(wrapper.get('[data-testid="admin-content-date"]').text()).toBe("Oct 7, 2026");
  });

  it.each([
    [true, "Free"],
    [false, "Premium"],
  ])("shows the access of an article (free: %s), without link", (isFree, label) => {
    const wrapper = factory({ isFree, duration: null }, "articles");

    expect(wrapper.find('[data-testid="admin-content-link"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="admin-content-last"]').text()).toBe(label);
  });

  it("shows dashes for what is missing", () => {
    const wrapper = factory({
      level: null, category: "", status: null, publishedAt: null, duration: null,
    });

    expect(wrapper.findAll("td").slice(2).map((cell) => cell.text())).toEqual(["—", "—", "—", "—", "—"]);
  });
});
