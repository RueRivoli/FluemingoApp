<script setup lang="ts" generic="T extends string">
/**
 * BaseSelect — native select with its label inside the box ("Status: All").
 *
 * @example
 * <BaseSelect v-model="status" label="Status" :options="[{ value: '', label: 'All' }]" />
 */
interface Props {
  label: string;
  options: readonly { value: T; label: string }[];
}

defineProps<Props>();

const selected = defineModel<T>({ required: true });
</script>

<template>
  <label class="base-select">
    <span class="base-select__label">{{ label }}:</span>
    <select v-model="selected" class="base-select__input" data-testid="base-select">
      <option v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
  </label>
</template>

<style scoped>
.base-select {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 10px 0 14px;
  border: 1px solid var(--color-word-text-faint);
  border-radius: 8px;
  background-color: var(--color-bg);
  font-size: 14px;
}

.base-select:focus-within {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.base-select__label {
  color: var(--color-text-light);
}

.base-select__input {
  height: 100%;
  border: 0;
  outline: 0;
  background: none;
  color: var(--color-text-primary);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}
</style>
