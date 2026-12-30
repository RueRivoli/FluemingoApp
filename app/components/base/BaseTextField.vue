<script setup lang="ts">
/**
 * BaseTextField — labelled text input, or textarea with `multiline`.
 *
 * @example
 * <BaseTextField v-model="title" label="Title" />
 * <BaseTextField v-model="note" label="Note" multiline />
 */
interface Props {
  label: string;
  multiline?: boolean;
  /** Red border; the message itself is shown by the parent */
  invalid?: boolean;
  /** Keyboard shown on touch devices */
  inputmode?: "text" | "decimal";
  /** Only updates the model when the field is left or Enter is pressed */
  lazy?: boolean;
  /** Language of the text, for spell checking and screen readers */
  lang?: string;
}

withDefaults(defineProps<Props>(), {
  multiline: false,
  invalid: false,
  inputmode: "text",
  lazy: false,
  lang: undefined,
});

const value = defineModel<string>({ required: true });
</script>

<template>
  <label class="text-field">
    <span class="text-field__label">{{ label }}</span>
    <textarea
      v-if="multiline"
      v-model="value"
      rows="2"
      :lang="lang"
      :aria-invalid="invalid"
      class="text-field__input text-field__input--multiline"
      data-testid="text-field-input"
    />
    <input
      v-else-if="lazy"
      v-model.lazy="value"
      type="text"
      :inputmode="inputmode"
      :lang="lang"
      :aria-invalid="invalid"
      class="text-field__input"
      data-testid="text-field-input"
    />
    <input
      v-else
      v-model="value"
      type="text"
      :inputmode="inputmode"
      :lang="lang"
      :aria-invalid="invalid"
      class="text-field__input"
      data-testid="text-field-input"
    />
  </label>
</template>

<style scoped>
.text-field {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.text-field__label {
  color: var(--color-text-muted);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
}

.text-field__input {
  width: 100%;
  min-height: 44px;
  padding: 9px 12px;
  border: 1px solid var(--color-word-text-faint);
  border-radius: 8px;
  background-color: var(--color-bg);
  color: var(--color-text-primary);
  font: inherit;
  font-size: 15px;
  line-height: 24px;
}

.text-field__input--multiline {
  resize: vertical;
  /* Grows with the text where supported; two rows elsewhere. */
  field-sizing: content;
}

.text-field__input:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.text-field__input[aria-invalid="true"] {
  border: 2px solid var(--color-error);
}
</style>
