<script setup lang="ts">
/**
 * AdminSentenceRow — a closed sentence of the transcript editor; a click opens it.
 *
 * @example
 * <AdminSentenceRow :entry="entry" risk-level="high" @select="open(entry.key)" />
 */
import AdminConfidenceBadge from "~/components/admin/AdminConfidenceBadge.vue";
import AdminTimestampBadge from "~/components/admin/AdminTimestampBadge.vue";
import type { SentenceEntry } from "~/types/transcript";
import type { TimestampRiskLevel } from "~/utils/timestampRisk";

interface Props {
  entry: SentenceEntry;
  /** Shows the risk on the timestamps instead of the confidence */
  riskLevel?: TimestampRiskLevel;
  /** The timeline shows this sentence, although it is closed */
  current?: boolean;
  /** What must be fixed before saving */
  problem?: string;
}

withDefaults(defineProps<Props>(), {
  riskLevel: undefined,
  current: false,
  problem: "",
});

const emit = defineEmits<{
  /** Fired when the row is clicked */
  select: [];
}>();
</script>

<template>
  <button
    type="button"
    :class="['sentence-row', { 'sentence-row--current': current }]"
    aria-expanded="false"
    data-testid="sentence-row"
    @click="emit('select')"
  >
    <span class="sentence-row__number">{{ entry.number }}</span>
    <span class="sentence-row__time">{{ entry.sentence.start ?? "—" }}</span>
    <span class="sentence-row__text">{{ entry.sentence.text }}</span>
    <span v-if="problem" class="sentence-row__problem" :title="problem" data-testid="sentence-row-problem">
      To fix
    </span>
    <AdminTimestampBadge v-if="riskLevel" :level="riskLevel" />
    <AdminConfidenceBadge v-else :sentence="entry.sentence" />
    <i class="fa-solid fa-chevron-down sentence-row__chevron" aria-hidden="true" />
  </button>
</template>

<style scoped>
.sentence-row {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  min-height: 56px;
  padding: 0 16px;
  border: 0;
  border-radius: 10px;
  background-color: var(--color-bg);
  color: var(--color-text-primary);
  font: inherit;
  font-size: 15px;
  text-align: left;
  cursor: pointer;
}

.sentence-row--current {
  box-shadow: inset 0 0 0 2px var(--color-primary-dark);
}

.sentence-row__chevron {
  flex-shrink: 0;
  color: var(--color-text-light);
  font-size: 12px;
}

.sentence-row:hover {
  background-color: var(--color-bg-muted);
}

.sentence-row:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.sentence-row__number,
.sentence-row__time {
  flex-shrink: 0;
  color: var(--color-text-light);
  font-size: 14px;
}

.sentence-row__number {
  min-width: 24px;
}

.sentence-row__time {
  min-width: 56px;
}

.sentence-row__text {
  flex: 1;
  overflow: hidden;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sentence-row__problem {
  color: var(--color-error);
  font-size: 13px;
  font-weight: 600;
}
</style>
