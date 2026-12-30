/**
 * @file Unit tests for AdminMessage.
 *
 * Covers:
 * - Title, optional text and action
 * - Announced as an alert for an error only
 */
import { mount } from "@vue/test-utils";
import AdminMessage from "./AdminMessage.vue";

const PROPS = { icon: "fa-regular fa-inbox", title: "No videos yet" };

describe("AdminMessage", () => {
  it("shows the title alone", () => {
    const wrapper = mount(AdminMessage, { props: PROPS });

    expect(wrapper.text()).toBe("No videos yet");
    expect(wrapper.attributes("role")).toBeUndefined();
  });

  it("shows an error with its action", () => {
    const wrapper = mount(AdminMessage, {
      props: { ...PROPS, text: "Try again.", tone: "error" },
      slots: { default: "<button>Retry</button>" },
    });

    expect(wrapper.attributes("role")).toBe("alert");
    expect(wrapper.text()).toContain("Try again.");
    expect(wrapper.find("button").exists()).toBe(true);
  });
});
