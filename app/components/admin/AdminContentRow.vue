<script setup lang="ts">
/**
 * AdminContentRow — one line of the back-office table. The title of a video
 * links to its transcript editor.
 *
 * @example
 * <AdminContentRow :item="item" type="videos" language="fr" />
 */
import { computed } from "vue";
import ContentPublicationBadge from "~/components/admin/ContentPublicationBadge.vue";
import LevelChip from "~/components/LevelChip.vue";
import type { AdminContentItem, AdminContentType } from "~/types/admin";
import { adminVideoPath } from "~/utils/adminContent";
import { formatDuration } from "~/utils/formatDuration";
import { formatShortDate } from "~/utils/formatShortDate";
import type { TargetLanguage } from "~/utils/languages";

interface Props {
  item: AdminContentItem;
  type: AdminContentType;
  language: TargetLanguage;
}

const props = defineProps<Props>();

const NO_VALUE = "—";

const isVideo = computed(() => props.type === "videos");
const date = computed(
  () => (props.item.publishedAt && formatShortDate(props.item.publishedAt)) || NO_VALUE,
);
const lastValue = computed(() => {
  if (isVideo.value) return formatDuration(props.item.duration) ?? NO_VALUE;
  return props.item.isFree ? "Free" : "Premium";
});
</script>

<template>
  <tr class="content-row" data-testid="admin-content-row">
    <td class="content-row__muted">{{ item.id }}</td>
    <td>
      <div class="content-row__content">
        <img
          v-if="item.imageUrl"
          :src="item.imageUrl"
          alt=""
          loading="lazy"
          :class="['content-row__image', { 'content-row__image--cover': type === 'audiobooks' }]"
        />
        <span
          v-else
          :class="['content-row__image', { 'content-row__image--cover': type === 'audiobooks' }]"
        />
        <div class="content-row__text">
          <NuxtLink
            v-if="isVideo"
            :to="adminVideoPath(language, item.id)"
            class="content-row__title content-row__title--link"
            :title="item.title"
            data-testid="admin-content-link"
          >
            {{ item.title }}
          </NuxtLink>
          <span v-else class="content-row__title" :title="item.title">{{ item.title }}</span>
          <span v-if="item.subtitle" class="content-row__subtitle">{{ item.subtitle }}</span>
        </div>
      </div>
    </td>
    <td>
      <LevelChip v-if="item.level" :level="item.level" :label="item.level" selected light />
      <template v-else>{{ NO_VALUE }}</template>
    </td>
    <td>{{ item.category || NO_VALUE }}</td>
    <td>
      <ContentPublicationBadge v-if="item.status" :status="item.status" />
      <template v-else>{{ NO_VALUE }}</template>
    </td>
    <td data-testid="admin-content-date">{{ date }}</td>
    <td data-testid="admin-content-last">{{ lastValue }}</td>
  </tr>
</template>

<style scoped>
.content-row {
  position: relative;
  height: 64px;
  border-bottom: 1px solid var(--color-border-muted);
  font-size: 14px;
}

.content-row:has(.content-row__title--link):hover {
  background-color: var(--color-bg-muted);
}

.content-row td {
  padding: 8px;
  vertical-align: middle;
}

.content-row td:first-child {
  padding-left: 20px;
}

.content-row td:last-child {
  padding-right: 20px;
}

.content-row__muted,
.content-row__subtitle {
  color: var(--color-text-light);
}

.content-row__content {
  display: flex;
  align-items: center;
  gap: 12px;
}

.content-row__image {
  flex-shrink: 0;
  width: 72px;
  height: 44px;
  border-radius: 6px;
  background-color: var(--color-chip-theme);
  object-fit: cover;
}

.content-row__image--cover {
  width: 36px;
  height: 48px;
}

.content-row__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.content-row__title,
.content-row__subtitle {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.content-row__title {
  color: var(--color-text-primary);
  font-size: 15px;
  font-weight: 500;
  text-decoration: none;
}

/* The whole row opens the video; the link stays the only focusable element. */
.content-row__title--link::after {
  content: "";
  position: absolute;
  inset: 0;
}

.content-row__title--link:focus-visible {
  outline: none;
}

.content-row__title--link:focus-visible::after {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

.content-row__subtitle {
  font-size: 13px;
}
</style>
