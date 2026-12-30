/**
 * @file Unit tests for AdminSaveBar.
 *
 * Covers:
 * - Status text of each state
 * - Save and Discard: enabled only when they make sense, events
 */
import { mount } from "@vue/test-utils";
import AdminSaveBar from "./AdminSaveBar.vue";

function factory(props = {}) {
  return mount(AdminSaveBar, { props: { changeCount: 0, errorCount: 0, ...props } });
}
const sel = (id: string) => `[data-testid="save-${id}"]`;
const isDisabled = (wrapper: ReturnType<typeof factory>, id: string) =>
  wrapper.get(sel(id)).attributes("disabled") !== undefined;

describe("AdminSaveBar", () => {
  it.each([
    [{}, "No changes"],
    [{ saved: true }, "Saved"],
    [{ changeCount: 1, saved: true }, "1 unsaved change"],
    [{ changeCount: 2 }, "2 unsaved changes"],
    [{ changeCount: 2, errorCount: 1 }, "1 error to fix"],
    [{ changeCount: 2, saving: true }, "Saving…"],
  ])("for %j says %s", (props, status) => {
    expect(factory(props).get(sel("status")).text()).toBe(status);
  });

  it.each([
    [{}, true, true],
    [{ changeCount: 1 }, false, false],
    [{ changeCount: 1, errorCount: 1 }, true, false],
    [{ changeCount: 1, saving: true }, true, true],
  ])("for %j, save disabled: %s, discard disabled: %s", (props, save, discard) => {
    const wrapper = factory(props);

    expect(isDisabled(wrapper, "submit")).toBe(save);
    expect(isDisabled(wrapper, "discard")).toBe(discard);
  });

  it("emits save and discard", async () => {
    const wrapper = factory({ changeCount: 1 });

    await wrapper.get(sel("submit")).trigger("click");
    await wrapper.get(sel("discard")).trigger("click");

    expect(wrapper.emitted("save")).toHaveLength(1);
    expect(wrapper.emitted("discard")).toHaveLength(1);
  });
});
