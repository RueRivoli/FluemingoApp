<script setup lang="ts">
/**
 * AdminTimestampBadge — how likely the timestamps of a sentence are wrong.
 *
 * @example
 * <AdminTimestampBadge level="high" />
 */
import type { TimestampRiskLevel } from "~/utils/timestampRisk";

defineProps<{ level: TimestampRiskLevel }>();

const LABELS: Record<TimestampRiskLevel, string> = {
  high: "Timestamps: high risk",
  medium: "Timestamps: medium risk",
  low: "Timestamps: low risk",
};
</script>

<template>
  <span :class="['timestamp-badge', `timestamp-badge--${level}`]" data-testid="timestamp-badge">
    {{ LABELS[level] }}
  </span>
</template>

<style scoped>
.timestamp-badge {
  flex-shrink: 0;
  padding: 4px 8px;
  border-radius: 6px;
  background-color: var(--color-chip-theme);
  color: var(--color-text-primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
}

.timestamp-badge--medium {
  background-color: var(--color-secondary-pastel);
}

.timestamp-badge--high {
  background-color: var(--color-danger-pastel);
}
</style>
