/**
 * @file Unit tests for AdminUnitPanel (the full editing is in AdminUnitsEditor.spec.ts).
 *
 * Covers:
 * - Title of a unit without text
 * - Tools: events, and when split and merge are disabled
 */
import { mount } from "@vue/test-utils";
import AdminUnitPanel from "./AdminUnitPanel.vue";

const factory = (text: string, canMerge = true) =>
  mount(AdminUnitPanel, {
    props: { modelValue: { text }, language: "en", confidence: null, canMerge },
  });
const sel = (id: string) => `[data-testid="${id}"]`;

describe("AdminUnitPanel", () => {
  it("names a unit without text", () => {
    expect(factory("").get("h4").text()).toBe("New unit");
  });

  it("emits what to do with the unit", async () => {
    const wrapper = factory("ai besoin");

    for (const id of ["add-before", "add-after", "split", "merge", "delete"]) {
      await wrapper.get(sel(`unit-${id}`)).trigger("click");
    }

    expect(wrapper.emitted("insert")).toEqual([[0], [1]]);
    expect(wrapper.emitted("split")).toHaveLength(1);
    expect(wrapper.emitted("merge")).toHaveLength(1);
    expect(wrapper.emitted("delete")).toHaveLength(1);
  });

  it("cannot split a single word nor merge the last unit", () => {
    const wrapper = factory("ai", false);

    expect(wrapper.get(sel("unit-split")).attributes("disabled")).toBeDefined();
    expect(wrapper.get(sel("unit-merge")).attributes("disabled")).toBeDefined();
  });
});
