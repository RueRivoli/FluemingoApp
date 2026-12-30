<script setup lang="ts">
/**
 * AdminTypeTabs — kinds of content of the back-office, as links (the kind is
 * in the URL), with the number of items of each.
 *
 * @example
 * <AdminTypeTabs type="videos" language="fr" :counts="counts" />
 */
import { ADMIN_CONTENT_TYPES, type AdminContentCounts, type AdminContentType } from "~/types/admin";
import { ADMIN_TYPE_LABELS, adminListPath } from "~/utils/adminContent";
import type { TargetLanguage } from "~/utils/languages";

interface Props {
  type: AdminContentType;
  language: TargetLanguage;
  /** null while they load or when they could not be loaded */
  counts?: AdminContentCounts | null;
}

withDefaults(defineProps<Props>(), { counts: null });
</script>

<template>
  <nav class="type-tabs" aria-label="Content type">
    <NuxtLink
      v-for="tab in ADMIN_CONTENT_TYPES"
      :key="tab"
      :to="adminListPath(language, tab)"
      replace
      :class="['type-tabs__tab', { 'type-tabs__tab--active': tab === type }]"
      :aria-current="tab === type ? 'page' : undefined"
      data-testid="admin-type-tab"
    >
      {{ ADMIN_TYPE_LABELS[tab] }}
      <span class="type-tabs__count" data-testid="admin-type-count">{{ counts?.[tab] ?? "–" }}</span>
    </NuxtLink>
  </nav>
</template>

<style scoped>
.type-tabs {
  display: flex;
  gap: 28px;
  padding: 0 20px;
  border-bottom: 1px solid var(--color-border-muted);
  overflow-x: auto;
}

.type-tabs__tab {
  padding: 15px 4px 12px;
  border-bottom: 3px solid transparent;
  color: var(--color-text-muted);
  font-weight: 600;
  line-height: 22px;
  text-decoration: none;
  white-space: nowrap;
}

.type-tabs__tab--active {
  border-bottom-color: var(--color-primary-dark);
  color: var(--color-primary-dark);
}

.type-tabs__tab:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

.type-tabs__count {
  margin-left: 4px;
  color: var(--color-text-light);
  font-size: 14px;
  font-weight: 400;
}
</style>
