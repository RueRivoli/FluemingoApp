import { onScopeDispose, readonly, ref, watch, type Ref } from "vue";

/** Long enough to type a word, short enough to feel immediate. */
export const DEBOUNCE_MS = 300;

/**
 * Follows a ref with a delay, e.g. to query once the typing stops.
 * @param source - The ref to follow
 * @returns The last value of the source, once it has not changed for DEBOUNCE_MS
 */
export function useDebouncedRef<T extends string | number>(source: Ref<T>): Readonly<Ref<T>> {
  const debounced = ref(source.value) as Ref<T>;
  let timer: ReturnType<typeof setTimeout> | undefined;

  watch(source, (value) => {
    clearTimeout(timer);
    timer = setTimeout(() => (debounced.value = value), DEBOUNCE_MS);
  });
  onScopeDispose(() => clearTimeout(timer));

  return readonly(debounced) as Readonly<Ref<T>>;
}
