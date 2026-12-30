/**
 * @file Unit tests for AppSidebar.
 *
 * Covers:
 * - Expanded by default: user badge, link labels, "Log out" label
 * - Home link first, with the user icon
 * - Toggle button: updates v-model:collapsed, label and aria-expanded follow the state
 * - Collapsed: avatar only, labels moved to aria-label/title, icon-only log out
 * - Active link marked from the current route
 * - Admin group: only for admins, active on the sub-pages of the back-office
 * - Log out: signs out then goes to the auth page, even when sign-out fails
 */
import { defineComponent, h } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { navigateTo, useRoute } from "#imports";
import { AUTH_PATH } from "~/utils/constants";
import AppSidebar from "./AppSidebar.vue";

const store = {
  isProfileLoading: false,
  isAdmin: false,
  fullName: "Marie Curie",
  avatarUrl: "avatar.png",
  signOut: jest.fn(),
};
// The real store reaches Supabase: the sidebar only needs these fields.
jest.mock("~/stores/user", () => ({ useUserStore: () => store }));

interface MenuItem {
  label: string;
  route?: string;
  icon?: string;
  items?: MenuItem[];
}

// PrimeVue's Menu is registered globally by the Nuxt module: this stub renders
// the #item slot for each entry, like the real menu does — a top-level item
// itself, a group (header with items) its items.
const MenuStub = defineComponent({
  props: { model: { type: Array, required: true } },
  setup(props, { slots }) {
    return () =>
      h(
        "div",
        (props.model as MenuItem[])
          .flatMap((entry) => entry.items ?? [entry])
          .map((item) => slots.item?.({ item, props: { action: {} } })),
      );
  },
});

const ButtonStub = defineComponent({
  props: ["label", "icon", "loading"],
  emits: ["click"],
  template: '<button :data-icon="icon" @click="$emit(\'click\')">{{ label }}</button>',
});

/** Mounts AppSidebar expanded on the Videos page; override props per test. */
function factory(props: Record<string, unknown> = {}) {
  return mount(AppSidebar, {
    props,
    global: {
      stubs: {
        Menu: MenuStub,
        Button: ButtonStub,
        Skeleton: true,
        UserAvatar: true,
        UserBadge: true,
        NuxtLink: { props: ["to"], template: '<a :href="to"><slot /></a>' },
      },
    },
  });
}

const sel = (id: string) => `[data-testid="${id}"]`;

describe("AppSidebar", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    store.isProfileLoading = false;
    store.isAdmin = false;
    jest.mocked(useRoute).mockReturnValue({ path: "/app/browse/videos/", params: {}, query: {} });
  });

  describe("expanded (default)", () => {
    it("shows the user badge, not the lone avatar", () => {
      const wrapper = factory();

      expect(wrapper.find(sel("app-sidebar-badge")).exists()).toBe(true);
      expect(wrapper.find(sel("app-sidebar-avatar")).exists()).toBe(false);
    });

    it("shows the label of every link", () => {
      const labels = factory()
        .findAll(sel("app-sidebar-link-label"))
        .map((label) => label.text());

      expect(labels).toEqual(["Home", "Videos", "Audiobooks", "Articles", "Flashcards"]);
    });

    it("starts the menu with a Home link showing the user icon", () => {
      const home = factory().findAll(sel("app-sidebar-link"))[0];

      expect(home?.attributes("href")).toBe("/app/home");
      expect(home?.find(".fa-user").exists()).toBe(true);
    });

    it('shows the "Log out" label', () => {
      expect(factory().get(sel("app-sidebar-logout")).text()).toBe("Log out");
    });

    it("marks the link of the current page as active, ignoring a trailing slash", () => {
      const active = factory().findAll(sel("app-sidebar-link")).filter((link) =>
        link.classes().includes("active"),
      );

      expect(active.map((link) => link.attributes("href"))).toEqual(["/app/browse/videos"]);
    });
  });

  describe("admin group", () => {
    const hrefs = () =>
      factory().findAll(sel("app-sidebar-link")).map((link) => link.attributes("href"));

    it("is hidden from the other users", () => {
      expect(hrefs()).not.toContain("/admin");
    });

    it("links admins to the back-office, active on its sub-pages", () => {
      store.isAdmin = true;
      jest.mocked(useRoute).mockReturnValue({ path: "/admin/videos/68", params: {}, query: {} });

      const link = factory().get('[href="/admin"]');

      expect(link.text()).toBe("Content");
      expect(link.classes()).toContain("active");
    });
  });

  describe("toggle", () => {
    it("asks to collapse the sidebar", async () => {
      const wrapper = factory();

      await wrapper.get(sel("app-sidebar-toggle")).trigger("click");

      expect(wrapper.emitted("update:collapsed")).toEqual([[true]]);
    });

    it("asks to expand a collapsed sidebar", async () => {
      const wrapper = factory({ collapsed: true });

      await wrapper.get(sel("app-sidebar-toggle")).trigger("click");

      expect(wrapper.emitted("update:collapsed")).toEqual([[false]]);
    });

    it.each([
      [false, "Collapse sidebar", "true"],
      [true, "Expand sidebar", "false"],
    ])("when collapsed is %s, is labelled %s with aria-expanded %s", (collapsed, label, expanded) => {
      const toggle = factory({ collapsed }).get(sel("app-sidebar-toggle"));

      expect(toggle.attributes("aria-label")).toBe(label);
      expect(toggle.attributes("aria-expanded")).toBe(expanded);
    });
  });

  describe("collapsed", () => {
    it("shows only the avatar", () => {
      const wrapper = factory({ collapsed: true });

      expect(wrapper.find(sel("app-sidebar-avatar")).exists()).toBe(true);
      expect(wrapper.find(sel("app-sidebar-badge")).exists()).toBe(false);
    });

    it("moves the link labels to aria-label and title", () => {
      const wrapper = factory({ collapsed: true });
      const firstLink = wrapper.findAll(sel("app-sidebar-link"))[0];

      expect(wrapper.find(sel("app-sidebar-link-label")).exists()).toBe(false);
      expect(firstLink?.attributes("aria-label")).toBe("Home");
      expect(firstLink?.attributes("title")).toBe("Home");
    });

    it("turns log out into an icon button with an accessible name", () => {
      const logout = factory({ collapsed: true }).get(sel("app-sidebar-logout"));

      expect(logout.text()).toBe("");
      expect(logout.attributes("aria-label")).toBe("Log out");
      expect(logout.attributes("data-icon")).toContain("fa-arrow-right-from-bracket");
    });
  });

  describe("log out", () => {
    it("signs out then goes to the auth page", async () => {
      const wrapper = factory();

      await wrapper.get(sel("app-sidebar-logout")).trigger("click");
      await flushPromises();

      expect(store.signOut).toHaveBeenCalled();
      expect(navigateTo).toHaveBeenCalledWith(AUTH_PATH, { replace: true });
    });

    it("still leaves the app when signing out fails", async () => {
      store.signOut.mockRejectedValueOnce(new Error("offline"));
      // logOut rethrows after redirecting; catch it so the test only checks the redirect.
      const onError = jest.fn();
      const wrapper = mount(AppSidebar, {
        global: {
          config: { errorHandler: onError },
          stubs: {
            Menu: MenuStub,
            Button: ButtonStub,
            Skeleton: true,
            UserAvatar: true,
            UserBadge: true,
            NuxtLink: true,
          },
        },
      });

      await wrapper.get(sel("app-sidebar-logout")).trigger("click");
      await flushPromises();

      expect(navigateTo).toHaveBeenCalledWith(AUTH_PATH, { replace: true });
    });
  });
});
