<script setup lang="ts" generic="T extends string">
/**
 * BaseSegmentedControl — a few exclusive choices side by side (radio group:
 * the arrow keys move between them).
 *
 * @example
 * <BaseSegmentedControl v-model="view" label="View" :options="[{ value: 'form', label: 'Form' }]" />
 */
import { nextTick, useId } from "vue";

interface Props {
  /** Name of the group, read by screen readers */
  label: string;
  options: readonly { value: T; label: string }[];
  /** Gray track, for a control laid on a white card */
  muted?: boolean;
}

withDefaults(defineProps<Props>(), { muted: false });

const selected = defineModel<T>({ required: true });

const name = useId();

async function handleChange(event: Event, value: T) {
  selected.value = value;
  await nextTick();
  // The parent may refuse the change: the browser has already checked the
  // radio, so put the selected one back.
  if (selected.value === value) return;
  const group = (event.target as HTMLElement).closest('[role="radiogroup"]');
  group?.querySelectorAll<HTMLInputElement>("input").forEach((input) => {
    input.checked = input.value === selected.value;
  });
}
</script>

<template>
  <div
    :class="['segmented', { 'segmented--muted': muted }]"
    role="radiogroup"
    :aria-label="label"
    data-testid="segmented"
  >
    <label
      v-for="option in options"
      :key="option.value"
      :class="['segmented__option', { 'segmented__option--active': option.value === selected }]"
    >
      <input
        type="radio"
        class="segmented__input"
        :name="name"
        :value="option.value"
        :checked="option.value === selected"
        data-testid="segmented-input"
        @change="handleChange($event, option.value)"
      />
      {{ option.label }}
    </label>
  </div>
</template>

<style scoped>
.segmented {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background-color: var(--color-bg);
}

.segmented--muted {
  background-color: var(--color-background);
}

.segmented__option {
  position: relative;
  padding: 11px 18px;
  border-radius: 8px;
  font-size: 16px;
  line-height: 22px;
  cursor: pointer;
}

.segmented__option--active {
  background-color: var(--color-primary-dark);
  color: var(--color-bg);
  font-weight: 600;
}

.segmented__option:focus-within {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

/* Covers its label: still focusable, unlike display: none. */
.segmented__input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}
</style>
