<script setup lang="ts">
/**
 * AdminContentFilters — search field, status and level of the back-office list.
 *
 * @example
 * <AdminContentFilters v-model:search="search" v-model:status="status" v-model:level="level" type="videos" />
 */
import { computed } from "vue";
import BaseSelect from "~/components/base/BaseSelect.vue";
import type { AdminContentType, PublicationStatus } from "~/types/admin";
import { PUBLICATION_STATUS_LABELS, STATUSES_BY_TYPE } from "~/utils/adminContent";
import { LEVELS, type Level } from "~/utils/constants";

const props = defineProps<{ type: AdminContentType }>();

const search = defineModel<string>("search", { required: true });
const status = defineModel<PublicationStatus | null>("status", { required: true });
const level = defineModel<Level | null>("level", { required: true });

/** Value of the "All" option: a select only holds strings. */
const ALL = "";
type StatusOption = PublicationStatus | typeof ALL;

const placeholder = computed(() =>
  props.type === "videos" ? "Search by title or channel" : "Search by title or author",
);
const statusOptions = computed<{ value: StatusOption; label: string }[]>(() => [
  { value: ALL, label: "All" },
  ...STATUSES_BY_TYPE[props.type].map((value) => ({
    value,
    label: PUBLICATION_STATUS_LABELS[value],
  })),
]);
const levelOptions = LEVELS.map((value) => ({ value, label: value }));

const statusValue = computed<StatusOption>({
  get: () => status.value ?? ALL,
  set: (value) => (status.value = value === ALL ? null : value),
});
// LEVELS[0] is "All".
const levelValue = computed<Level>({
  get: () => level.value ?? LEVELS[0],
  set: (value) => (level.value = value === LEVELS[0] ? null : value),
});
</script>

<template>
  <div class="content-filters" role="search">
    <label class="content-filters__search">
      <span class="fa-regular fa-magnifying-glass" aria-hidden="true" />
      <input
        v-model="search"
        type="search"
        :placeholder="placeholder"
        :aria-label="placeholder"
        class="content-filters__input"
        data-testid="admin-search"
      />
    </label>
    <BaseSelect v-model="statusValue" label="Status" :options="statusOptions" />
    <BaseSelect v-model="levelValue" label="Level" :options="levelOptions" />
  </div>
</template>

<style scoped>
.content-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 20px;
}

.content-filters__search {
  display: flex;
  flex: 0 1 360px;
  align-items: center;
  gap: 10px;
  height: 44px;
  padding: 0 14px;
  border: 1px solid var(--color-word-text-faint);
  border-radius: 8px;
  color: var(--color-text-light);
  font-size: 14px;
}

.content-filters__search:focus-within {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.content-filters__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  outline: 0;
  background: none;
  color: var(--color-text-primary);
  font: inherit;
}

.content-filters__input::placeholder {
  color: var(--color-text-light);
}
</style>
