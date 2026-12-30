<script setup lang="ts">
/**
 * BaseCopyButton — copies a text to the clipboard and says so for a moment.
 *
 * @example
 * <BaseCopyButton :get-text="() => JSON.stringify(data)">Copy JSON</BaseCopyButton>
 */
import { onBeforeUnmount, ref } from "vue";
import BaseSmallButton from "~/components/base/BaseSmallButton.vue";

interface Props {
  /** Called on click only: the text may be long to build */
  getText: () => string;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), { disabled: false });

const FEEDBACK_MS = 2000;

const feedback = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;

async function copy() {
  clearTimeout(timer);
  try {
    await navigator.clipboard.writeText(props.getText());
    feedback.value = "Copied";
  } catch {
    // Refused by the browser, or page not served over HTTPS.
    feedback.value = "Copy failed";
  }
  timer = setTimeout(() => (feedback.value = ""), FEEDBACK_MS);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <BaseSmallButton :disabled="disabled" @click="copy">
    <span aria-live="polite">
      <template v-if="feedback">{{ feedback }}</template>
      <slot v-else />
    </span>
  </BaseSmallButton>
</template>
