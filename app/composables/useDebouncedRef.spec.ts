/**
 * @file Unit tests for useDebouncedRef.
 *
 * Covers:
 * - Starts with the value of the source
 * - Only takes the last value, once the source is quiet
 * - Nothing happens after the scope is disposed
 */
import { effectScope, nextTick, ref } from "vue";
import { DEBOUNCE_MS, useDebouncedRef } from "./useDebouncedRef";

describe("useDebouncedRef", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("follows the source once it is quiet", async () => {
    const source = ref("a");
    const debounced = effectScope().run(() => useDebouncedRef(source));
    source.value = "ab";
    await nextTick();
    jest.advanceTimersByTime(DEBOUNCE_MS - 1);
    source.value = "abc";
    await nextTick();
    jest.advanceTimersByTime(DEBOUNCE_MS - 1);

    expect(debounced?.value).toBe("a");

    jest.advanceTimersByTime(1);
    expect(debounced?.value).toBe("abc");
  });

  it("stops with its scope", async () => {
    const source = ref("a");
    const scope = effectScope();
    const debounced = scope.run(() => useDebouncedRef(source));
    source.value = "b";
    await nextTick();
    scope.stop();
    jest.runAllTimers();

    expect(debounced?.value).toBe("a");
  });
});
