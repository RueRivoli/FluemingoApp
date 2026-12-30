<script setup lang="ts">
/**
 * AdminContentTable — articles, audiobooks or videos of the back-office.
 * Shows placeholder rows while loading.
 *
 * @example
 * <AdminContentTable :items="items" type="videos" language="fr" :loading="pending" />
 */
import { computed } from "vue";
import AdminContentRow from "~/components/admin/AdminContentRow.vue";
import type { AdminContentItem, AdminContentType } from "~/types/admin";
import { ADMIN_TYPE_LABELS } from "~/utils/adminContent";
import type { TargetLanguage } from "~/utils/languages";

interface Props {
  items: readonly AdminContentItem[];
  type: AdminContentType;
  language: TargetLanguage;
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), { loading: false });

const SKELETON_ROWS = 8;

const columns = computed(() => {
  const isVideo = props.type === "videos";
  return [
    { label: "ID", width: "76px" },
    { label: "Title", width: "auto" },
    { label: "Level", width: "72px" },
    { label: props.type === "articles" ? "Themes" : "Category", width: "190px" },
    { label: "Status", width: "140px" },
    // published_at of a video is its publication on YouTube.
    { label: isVideo ? "On YouTube" : "Published", width: "124px" },
    { label: isVideo ? "Duration" : "Access", width: "100px" },
  ];
});
</script>

<template>
  <div class="content-table">
    <table :aria-label="ADMIN_TYPE_LABELS[type]" :aria-busy="loading">
      <thead>
        <tr>
          <th
            v-for="column in columns"
            :key="column.label"
            scope="col"
            :style="{ width: column.width }"
            data-testid="admin-table-column"
          >
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody v-if="loading">
        <tr v-for="row in SKELETON_ROWS" :key="row" class="content-table__skeleton" data-testid="admin-skeleton-row">
          <td v-for="column in columns" :key="column.label"><span /></td>
        </tr>
      </tbody>
      <tbody v-else>
        <AdminContentRow
          v-for="item in items"
          :key="item.id"
          :item="item"
          :type="type"
          :language="language"
        />
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.content-table {
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 960px;
  border-collapse: collapse;
  table-layout: fixed;
}

th {
  height: 40px;
  padding: 0 8px;
  background-color: var(--color-bg-muted);
  color: var(--color-text-muted);
  font-size: 13px;
  font-weight: 500;
  text-align: left;
}

th:first-child {
  padding-left: 20px;
}

.content-table__skeleton {
  height: 64px;
  border-bottom: 1px solid var(--color-border-muted);
}

.content-table__skeleton td {
  padding: 8px;
}

.content-table__skeleton td:first-child {
  padding-left: 20px;
}

.content-table__skeleton span {
  display: block;
  width: 70%;
  height: 14px;
  border-radius: 6px;
  background-color: var(--color-chip-theme);
}
</style>
