<script setup lang="ts">
/**
 * ContentPublicationBadge — publication status in the back-office. Drafts use
 * the DraftBadge of the content cards.
 *
 * @example
 * <ContentPublicationBadge status="published" />
 */
import { computed } from "vue";
import DraftBadge from "~/components/DraftBadge.vue";
import type { PublicationStatus } from "~/types/admin";
import { PUBLICATION_STATUS_LABELS } from "~/utils/adminContent";

const props = defineProps<{ status: PublicationStatus }>();

const label = computed(() => PUBLICATION_STATUS_LABELS[props.status]);
</script>

<template>
  <DraftBadge v-if="status === 'draft'" />
  <span
    v-else
    :class="['publication-badge', `publication-badge--${status}`]"
    data-testid="publication-badge"
  >
    <span class="publication-badge__dot" aria-hidden="true" />
    {{ label }}
  </span>
</template>

<style scoped>
.publication-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border: 1px solid transparent;
  border-radius: 6px;
  color: var(--color-text-primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
  text-transform: uppercase;
  white-space: nowrap;
}

.publication-badge__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: currentcolor;
}

.publication-badge--published {
  border-color: var(--color-success);
}

.publication-badge--published .publication-badge__dot {
  background-color: var(--color-success);
}

.publication-badge--archived {
  background-color: var(--color-chip-theme);
}

.publication-badge--unavailable {
  background-color: var(--color-danger-pastel);
}

.publication-badge--unavailable .publication-badge__dot {
  background-color: var(--color-danger);
}
</style>
