<script setup lang="ts">
/**
 * AdminTranscriptList — right column of the transcript editor: the order of
 * the sentences and the list, the open one being replaced by its editor (slot).
 *
 * @example
 * <AdminTranscriptList :entries="entries" order="confidence" selected-key="0-3" :risks="risks" :problems="problems" @select="open">
 *   <AdminSentenceEditor … />
 * </AdminTranscriptList>
 */
import { computed, ref, watch } from "vue";
import AdminSentenceRow from "~/components/admin/AdminSentenceRow.vue";
import BaseSegmentedControl from "~/components/base/BaseSegmentedControl.vue";
import type { SentenceEntry, SentenceOrder } from "~/types/transcript";
import type { TimestampRisk } from "~/utils/timestampRisk";
import { isLowConfidence, LOW_CONFIDENCE } from "~/utils/transcriptOrder";

interface Props {
  entries: readonly SentenceEntry[];
  selectedKey: string | null;
  /** The selected sentence is closed: it is a row like the others */
  collapsed?: boolean;
  /** How likely the timestamps are wrong, by sentence key */
  risks: ReadonlyMap<string, TimestampRisk>;
  /** What must be fixed before saving, by sentence key */
  problems: ReadonlyMap<string, string>;
}

const props = withDefaults(defineProps<Props>(), { collapsed: false });

const emit = defineEmits<{
  /** Fired when a closed sentence is clicked, with its key */
  select: [key: string];
}>();

const order = defineModel<SentenceOrder>("order", { required: true });

const ORDER_OPTIONS = [
  { value: "confidence", label: "Lowest confidence first" },
  { value: "timestamps", label: "By timestamps trust" },
  { value: "video", label: "Video order" },
] as const;

const summary = computed(() => {
  const sentences = props.entries.map((entry) => entry.sentence);
  const hasConfidence = sentences.some((sentence) => typeof sentence.confidence === "number");
  const issues = Array.from(props.risks.values()).filter((risk) => risk.level === "high").length;
  return [
    `${sentences.length} ${sentences.length === 1 ? "sentence" : "sentences"}`,
    hasConfidence
      ? `${sentences.filter(isLowConfidence).length} under ${LOW_CONFIDENCE}`
      : "no confidence in this transcript",
    `${issues} timestamp ${issues === 1 ? "issue" : "issues"}`,
  ].join(" · ");
});

const root = ref<HTMLElement | null>(null);

// The button just clicked is replaced: the focus goes to the one that undoes
// it, which also brings the sentence back into view if the list moved.
watch(
  () => [props.selectedKey, props.collapsed],
  () => {
    const toggle = props.collapsed ? ".sentence-row--current" : '[aria-expanded="true"]';
    root.value?.querySelector<HTMLElement>(toggle)?.focus();
  },
  { flush: "post" },
);
</script>

<template>
  <div ref="root" class="transcript-list">
    <div class="transcript-list__header">
      <BaseSegmentedControl v-model="order" label="Order of the sentences" :options="ORDER_OPTIONS" />
      <p class="transcript-list__summary" data-testid="transcript-summary">{{ summary }}</p>
    </div>
    <template v-for="entry in entries" :key="entry.key">
      <slot v-if="entry.key === selectedKey && !collapsed" />
      <AdminSentenceRow
        v-else
        :entry="entry"
        :risk-level="order === 'timestamps' ? risks.get(entry.key)?.level : undefined"
        :current="entry.key === selectedKey"
        :problem="problems.get(entry.key)"
        @select="emit('select', entry.key)"
      />
    </template>
  </div>
</template>

<style scoped>
.transcript-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.transcript-list__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}

.transcript-list__summary {
  color: var(--color-text-light);
  font-size: 14px;
}
</style>
