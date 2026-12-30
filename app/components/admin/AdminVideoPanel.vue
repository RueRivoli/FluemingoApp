<script setup lang="ts">
/**
 * AdminVideoPanel — left column of the transcript editor: the video, the text
 * of the open sentence, its timeline and its playback.
 *
 * @example
 * <AdminVideoPanel ref="panel" :video="video" :entries="entries" :selected="entry" @time-update="setTime" @change-times="setTimes" />
 */
import { computed, onMounted, ref, watch } from "vue";
import AdminSentenceTimeline from "~/components/admin/AdminSentenceTimeline.vue";
import BaseSmallButton from "~/components/base/BaseSmallButton.vue";
import VideoPlayer from "~/components/videos/VideoPlayer.vue";
import {
  SLOW_RATE,
  useSentencePlayback,
  type PlayerControls,
} from "~/composables/useSentencePlayback";
import type { AdminVideo } from "~/types/admin";
import type { SentenceEntry } from "~/types/transcript";
import type { TimeRange } from "~/utils/timeline";
import { sentenceDuration } from "~/utils/transcriptEditor";

interface Props {
  video: AdminVideo;
  entries: readonly SentenceEntry[];
  /** The open sentence; null without transcript */
  selected: SentenceEntry | null;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  /** Position of the video, in seconds */
  timeUpdate: [seconds: number];
  /** An edge of the open sentence was moved */
  changeTimes: [times: TimeRange];
}>();

const player = ref<PlayerControls | null>(null);
const { isLooping, isSlow, play, moveTo, toggleSlow, handleTime } = useSentencePlayback(player);

const currentTime = ref(0);
const canPlay = computed(
  () => !!props.selected && sentenceDuration(props.selected.sentence) !== null,
);

// Opening a sentence shows its start; its edits do not move the video.
function moveToSelected() {
  const start = props.selected?.sentence.start;
  if (typeof start === "number") moveTo(start);
}

onMounted(moveToSelected);
watch(() => props.selected?.key, moveToSelected);

defineExpose({ moveToSelected });

function handleTimeUpdate(seconds: number) {
  currentTime.value = seconds;
  handleTime(seconds);
  emit("timeUpdate", seconds);
}

function playSelected() {
  const { start, end } = props.selected?.sentence ?? {};
  if (typeof start === "number" && typeof end === "number") play(start, end);
}
</script>

<template>
  <div class="video-panel">
    <VideoPlayer
      ref="player"
      :youtube-id="video.youtubeId"
      :title="video.title"
      @time-update="handleTimeUpdate"
    />
    <section v-if="selected" class="video-panel__card">
      <header class="video-panel__header">
        <h2 class="video-panel__title">Sentence {{ selected.number }} on the timeline</h2>
        <span class="video-panel__help">Drag the edges</span>
      </header>
      <p class="video-panel__text" data-testid="video-panel-text">{{ selected.sentence.text }}</p>
      <AdminSentenceTimeline
        :entries="entries"
        :selected-key="selected.key"
        :current-time="currentTime"
        @change="emit('changeTimes', $event)"
      />
      <div class="video-panel__actions">
        <BaseSmallButton :disabled="!canPlay" data-testid="video-panel-play" @click="playSelected">
          Play sentence
        </BaseSmallButton>
        <BaseSmallButton
          :pressed="isLooping"
          data-testid="video-panel-loop"
          @click="isLooping = !isLooping"
        >
          Loop
        </BaseSmallButton>
        <BaseSmallButton :pressed="isSlow" data-testid="video-panel-slow" @click="toggleSlow">
          {{ SLOW_RATE }}×
        </BaseSmallButton>
      </div>
    </section>
  </div>
</template>

<style scoped>
.video-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.video-panel__card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 12px;
  background-color: var(--color-bg);
}

.video-panel__header,
.video-panel__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.video-panel__title {
  flex: 1;
  font-size: 16px;
  font-weight: 600;
}

.video-panel__help {
  color: var(--color-text-light);
  font-size: 13px;
}

.video-panel__text {
  font-size: 15px;
  line-height: 24px;
}
</style>
