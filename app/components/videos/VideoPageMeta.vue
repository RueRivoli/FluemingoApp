<script setup lang="ts">
/**
 * VideoPageMeta — row of facts under the title of the video page (Figma
 * "Video page" › meta): the DRAFT badge for drafts, the level, category and theme chips, a divider, then the
 * YouTube channel (avatar and name). Unknown facts are left out; the divider
 * only shows when there are both chips and a channel.
 *
 * @example
 * <VideoPageMeta :video="video" />
 */
import { computed } from "vue";
import ContentCategoryChip from "~/components/content/ContentCategoryChip.vue";
import DraftBadge from "~/components/DraftBadge.vue";
import LevelChip from "~/components/LevelChip.vue";
import ThemeChip from "~/components/ThemeChip.vue";
import VideoChannel from "~/components/videos/VideoChannel.vue";
import type { VideoInfo } from "~/types/video";
import { VIDEO_CATEGORIES } from "~/utils/videos";

interface Props {
  /** The video whose facts are shown */
  video: VideoInfo;
}

const props = defineProps<Props>();

const category = computed(() =>
  props.video.category ? VIDEO_CATEGORIES[props.video.category] : null,
);
const hasChips = computed(
  () =>
    props.video.isDraft ||
    Boolean(props.video.level) ||
    Boolean(category.value) ||
    props.video.themes.length > 0,
);
</script>

<template>
  <div
    v-if="video.channel || hasChips"
    class="video-page-meta"
    data-testid="video-page-meta"
  >
    <DraftBadge v-if="video.isDraft" />
    <!-- Same 30px height as the category chip next to it: 18px text, 5px
         padding plus the 1px border the category chip does not have. -->
    <LevelChip
      v-if="video.level"
      :level="video.level"
      :label="video.level"
      selected
      class="px-[9px] py-[5px] text-sm leading-[18px]"
    />
    <ContentCategoryChip v-if="category" :label="category.label" :icon="category.icon" />
    <ThemeChip
      v-for="theme in video.themes"
      :key="theme.id"
      :label="theme.label"
      :icon="theme.icon"
    />
    <span
      v-if="video.channel && hasChips"
      class="video-page-meta__divider"
      aria-hidden="true"
      data-testid="video-page-meta-divider"
    />
    <VideoChannel
      v-if="video.channel"
      :name="video.channel"
      :avatar-url="video.channelAvatarUrl"
      size="md"
    />
  </div>
</template>

<style scoped>
/* Wraps on narrow screens instead of overflowing. */
.video-page-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.video-page-meta__divider {
  width: 1px;
  height: 18px;
  background-color: var(--color-chip-theme);
}
</style>
