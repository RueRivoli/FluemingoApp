/**
 * @file Unit tests for AdminTypeTabs.
 *
 * Covers:
 * - One link per kind of content, carrying the language
 * - Current tab, counts, and a dash without counts
 */
import { mount } from "@vue/test-utils";
import AdminTypeTabs from "./AdminTypeTabs.vue";

function factory(props = {}) {
  return mount(AdminTypeTabs, {
    props: { type: "videos", language: "es", ...props },
    global: { stubs: { NuxtLink: { props: ["to"], template: '<a :href="to"><slot /></a>' } } },
  });
}

describe("AdminTypeTabs", () => {
  it("links to each kind of content", () => {
    const tabs = factory().findAll('[data-testid="admin-type-tab"]');

    expect(tabs.map((tab) => tab.attributes("href"))).toEqual([
      "/admin?lang=es&type=articles",
      "/admin?lang=es&type=audiobooks",
      "/admin?lang=es&type=videos",
    ]);
    expect(tabs.map((tab) => tab.attributes("aria-current"))).toEqual([undefined, undefined, "page"]);
  });

  it("shows the counts, or dashes without them", () => {
    const counts = (wrapper: ReturnType<typeof factory>) =>
      wrapper.findAll('[data-testid="admin-type-count"]').map((count) => count.text());

    expect(counts(factory({ counts: { articles: 3, audiobooks: 0, videos: 12 } }))).toEqual(["3", "0", "12"]);
    expect(counts(factory())).toEqual(["–", "–", "–"]);
  });
});
