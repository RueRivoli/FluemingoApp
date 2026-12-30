<script setup lang="ts">
import { computed } from "vue";
import { useAsyncData, useRoute } from "#imports";
import AdminMessage from "~/components/admin/AdminMessage.vue";
import AdminTranscriptEditor from "~/components/admin/AdminTranscriptEditor.vue";
import BaseButton from "~/components/base/BaseButton.vue";
import * as adminContentService from "~/services/adminContentService";
import { useUserStore } from "~/stores/user";
import { toTargetLanguage } from "~/utils/languages";

const route = useRoute();
const userStore = useUserStore();

const videoId = Number(route.params.id);
const language =
  toTargetLanguage(String(route.query.lang ?? "")) ?? userStore.contentLanguage;

const { data: video, pending, error, refresh } = useAsyncData(
  `admin-video-${language}-${route.params.id}`,
  () =>
    Number.isInteger(videoId)
      ? adminContentService.getAdminVideo(language, videoId)
      : Promise.resolve(null),
  // Never a cached transcript: saving over an old version would be refused.
  { getCachedData: () => undefined },
);

const title = computed(() => video.value?.title ?? "Video");

useHead(() => ({ title: `${title.value} — Fluemingo admin` }));
</script>

<template>
  <div>
    <AdminMessage
      v-if="error"
      icon="fa-regular fa-triangle-exclamation"
      tone="error"
      title="The video could not be loaded"
      text="Check your connection, then try again."
    >
      <BaseButton @click="refresh()">Try again</BaseButton>
    </AdminMessage>
    <div v-else-if="pending" class="flex flex-col gap-6 lg:flex-row" role="status" aria-label="Loading">
      <Skeleton width="440px" height="248px" class="max-w-full" />
      <div class="flex flex-1 flex-col gap-3">
        <Skeleton v-for="row in 8" :key="row" height="56px" />
      </div>
    </div>
    <AdminTranscriptEditor v-else-if="video" :video="video" :language="language" />
    <AdminMessage
      v-else
      icon="fa-regular fa-inbox"
      title="This video does not exist"
      text="Check the address, or go back to the list."
    />
  </div>
</template>
