<script setup lang="ts">
/**
 * AdminPagination — "1–20 of 48" with the previous and next buttons.
 *
 * @example
 * <AdminPagination v-model:page="page" :page-size="20" :total="48" />
 */
import { computed } from "vue";
import BaseSmallButton from "~/components/base/BaseSmallButton.vue";

interface Props {
  pageSize: number;
  /** Number of items across all pages */
  total: number;
}

const props = defineProps<Props>();

/** 1-based */
const page = defineModel<number>("page", { required: true });

const first = computed(() => (page.value - 1) * props.pageSize + 1);
const last = computed(() => Math.min(page.value * props.pageSize, props.total));
</script>

<template>
  <nav class="pagination" aria-label="Pages">
    <span data-testid="pagination-range">{{ first }}–{{ last }} of {{ total }}</span>
    <BaseSmallButton
      aria-label="Previous page"
      :disabled="page <= 1"
      data-testid="pagination-previous"
      @click="page -= 1"
    >
      <span class="fa-regular fa-chevron-left" aria-hidden="true" />
    </BaseSmallButton>
    <BaseSmallButton
      aria-label="Next page"
      :disabled="last >= total"
      data-testid="pagination-next"
      @click="page += 1"
    >
      <span class="fa-regular fa-chevron-right" aria-hidden="true" />
    </BaseSmallButton>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 8px 20px;
  color: var(--color-text-muted);
  font-size: 14px;
}
</style>
