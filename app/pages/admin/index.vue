<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { navigateTo, useAsyncData, useRoute } from "#imports";
import AdminContentFilters from "~/components/admin/AdminContentFilters.vue";
import AdminContentTable from "~/components/admin/AdminContentTable.vue";
import AdminMessage from "~/components/admin/AdminMessage.vue";
import AdminPagination from "~/components/admin/AdminPagination.vue";
import AdminTypeTabs from "~/components/admin/AdminTypeTabs.vue";
import BaseButton from "~/components/base/BaseButton.vue";
import BaseSegmentedControl from "~/components/base/BaseSegmentedControl.vue";
import { useDebouncedRef } from "~/composables/useDebouncedRef";
import * as adminContentService from "~/services/adminContentService";
import { useUserStore } from "~/stores/user";
import type { PublicationStatus } from "~/types/admin";
import {
  ADMIN_PAGE_SIZE,
  ADMIN_TYPE_LABELS,
  adminListPath,
  emptyListTitle,
  STATUSES_BY_TYPE,
  toAdminContentType,
} from "~/utils/adminContent";
import { ADMIN_PATH, HOME_PATH, type Level } from "~/utils/constants";
import { LANGUAGE_NAMES, TARGET_LANGUAGES, toTargetLanguage } from "~/utils/languages";

useHead({ title: "Content — Fluemingo admin" });

const route = useRoute();
const userStore = useUserStore();

// Language and type live in the URL: coming back from a video keeps them.
const language = computed({
  get: () => toTargetLanguage(String(route.query.lang ?? "")) ?? userStore.contentLanguage,
  set: (value) => void navigateTo(adminListPath(value, type.value), { replace: true }),
});
const type = computed(() => toAdminContentType(route.query.type));

const search = ref("");
const debouncedSearch = useDebouncedRef(search);
const status = ref<PublicationStatus | null>(null);
const level = ref<Level | null>(null);
const page = ref(1);

const languageOptions = TARGET_LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }));
const hasFilters = computed(() => !!(debouncedSearch.value.trim() || status.value || level.value));

const { data, pending, error, refresh } = useAsyncData(
  () =>
    ["admin", language.value, type.value, status.value, level.value, page.value, debouncedSearch.value].join("-"),
  () =>
    adminContentService.getAdminContent({
      language: language.value,
      type: type.value,
      search: debouncedSearch.value,
      status: status.value,
      level: level.value,
      page: page.value,
    }),
);
// The list works without the counts: their error only hides the numbers.
const { data: counts } = useAsyncData(
  () => `admin-counts-${language.value}`,
  () => adminContentService.getAdminContentCounts(language.value),
);

// Sync flush: the page is reset before the data key is recomputed, so the old
// page of the new filters is never fetched.
watch([language, type, debouncedSearch, status, level], () => (page.value = 1), { flush: "sync" });
// "Archived" does not exist for videos, nor "unavailable" for the others.
watch(type, (next) => {
  if (status.value && !STATUSES_BY_TYPE[next].includes(status.value)) status.value = null;
}, { flush: "sync" });

function clearFilters() {
  search.value = "";
  status.value = null;
  level.value = null;
}
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-x-4">
    <PageTitle
      title="Content"
      :crumbs="[
        { text: 'Home', href: HOME_PATH },
        { text: 'Admin', href: ADMIN_PATH },
      ]"
    />
    <BaseSegmentedControl
      v-model="language"
      label="Content language"
      :options="languageOptions"
      class="mb-4"
    />
  </div>

  <section class="overflow-hidden rounded-xl bg-bg">
    <AdminTypeTabs :type="type" :language="language" :counts="counts" />
    <AdminContentFilters
      v-model:search="search"
      v-model:status="status"
      v-model:level="level"
      :type="type"
    />

    <AdminMessage
      v-if="error"
      icon="fa-regular fa-triangle-exclamation"
      tone="error"
      :title="`${ADMIN_TYPE_LABELS[type]} could not be loaded`"
      text="Check your connection, then try again."
    >
      <BaseButton @click="refresh()">Try again</BaseButton>
    </AdminMessage>
    <AdminContentTable v-else-if="pending || !data" :items="[]" :type="type" :language="language" loading />
    <template v-else-if="data.items.length">
      <AdminContentTable :items="data.items" :type="type" :language="language" />
      <AdminPagination v-model:page="page" :page-size="ADMIN_PAGE_SIZE" :total="data.total" />
    </template>
    <AdminMessage
      v-else-if="hasFilters"
      icon="fa-regular fa-magnifying-glass"
      :title="`No ${type} match your filters`"
      text="Try another title, or clear the search, status and level."
    >
      <BaseButton variant="outline" @click="clearFilters">Clear filters</BaseButton>
    </AdminMessage>
    <AdminMessage
      v-else
      icon="fa-regular fa-inbox"
      :title="emptyListTitle(language, type)"
      :text="`${ADMIN_TYPE_LABELS[type]} appear here as soon as they are added, drafts included.`"
    />
  </section>
</template>
