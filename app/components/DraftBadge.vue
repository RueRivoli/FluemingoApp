<script setup lang="ts">
/**
 * DraftBadge — red "DRAFT" badge marking content that users cannot see yet.
 * Only admins ever receive draft rows (RLS), so nobody else sees it.
 * Same badge as DraftBadge in the mobile app.
 *
 * @example
 * <DraftBadge v-if="video.isDraft" />
 */
interface Props {
  /** Text of the badge */
  label?: string;
}

withDefaults(defineProps<Props>(), {
  label: "DRAFT",
});
</script>

<template>
  <span class="draft-badge" data-testid="draft-badge">
    <span
      class="draft-badge__icon fa-solid fa-pen"
      aria-hidden="true"
      data-testid="draft-badge-icon"
    />
    <span data-testid="draft-badge-label">{{ label }}</span>
  </span>
</template>

<style scoped>
.draft-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border: 1px solid var(--color-outline);
  border-radius: 6px;
  background-color: var(--color-error);
  color: var(--color-bg);
  font-size: 12px;
  font-weight: 800;
  line-height: 16px;
  letter-spacing: 0.3px;
  white-space: nowrap;
}

.draft-badge__icon {
  font-size: 11px;
}
</style>
