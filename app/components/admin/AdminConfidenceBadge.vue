<script setup lang="ts">
/**
 * AdminConfidenceBadge — confidence of the transcription in a sentence, pink
 * when low. Nothing when it is unknown.
 *
 * @example
 * <AdminConfidenceBadge :sentence="sentence" detailed />
 */
import { computed } from "vue";
import type { TranscriptSentence } from "~/types/transcript";
import { isLowConfidence } from "~/utils/transcriptOrder";

interface Props {
  sentence: TranscriptSentence;
  /** Writes "Confidence" before the value */
  detailed?: boolean;
}

const props = withDefaults(defineProps<Props>(), { detailed: false });

const label = computed(() => {
  const { confidence } = props.sentence;
  if (typeof confidence !== "number") return "";
  return `${props.detailed ? "Confidence " : ""}${confidence.toFixed(2)}`;
});
</script>

<template>
  <span
    v-if="label"
    :class="['confidence-badge', { 'confidence-badge--low': isLowConfidence(sentence) }]"
    data-testid="confidence-badge"
  >
    {{ label }}
  </span>
</template>

<style scoped>
.confidence-badge {
  flex-shrink: 0;
  padding: 4px 8px;
  border-radius: 6px;
  background-color: var(--color-chip-theme);
  color: var(--color-text-primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
}

.confidence-badge--low {
  background-color: var(--color-danger-pastel);
}
</style>
