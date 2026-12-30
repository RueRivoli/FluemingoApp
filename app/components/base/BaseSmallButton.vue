<script setup lang="ts">
/**
 * BaseSmallButton — compact outlined button for the tools of an editor.
 *
 * @example
 * <BaseSmallButton @click="split">Split</BaseSmallButton>
 * <BaseSmallButton :pressed="isLooping" @click="toggle">Loop</BaseSmallButton>
 */
interface Props {
  disabled?: boolean;
  /** On/off state of a toggle; leave out for a plain button */
  pressed?: boolean;
}

// `undefined` default: without it Vue turns a missing boolean into false, and
// a plain button would be announced as a toggle.
withDefaults(defineProps<Props>(), { disabled: false, pressed: undefined });

const emit = defineEmits<{
  /** Fired when the button is clicked and not disabled */
  click: [event: MouseEvent];
}>();
</script>

<template>
  <button
    type="button"
    class="small-button"
    :disabled="disabled"
    :aria-pressed="pressed"
    data-testid="small-button"
    @click="emit('click', $event)"
  >
    <slot />
  </button>
</template>

<style scoped>
.small-button {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid var(--color-word-text-faint);
  border-radius: 8px;
  background-color: var(--color-bg);
  color: var(--color-text-primary);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
}

.small-button:hover:not(:disabled) {
  background-color: var(--color-bg-muted);
}

.small-button[aria-pressed="true"] {
  border-color: var(--color-primary-dark);
  background-color: var(--color-primary-dark);
  color: var(--color-bg);
}

.small-button:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.small-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
