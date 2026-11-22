<script setup lang="ts">
/**
 * VideoDescription — lead of the video page, under the title: the video's
 * description. Cut to two lines; a long one gets a "More" / "Less" toggle.
 *
 * @example
 * <VideoDescription text="Follow Camille from her morning coffee to the Seine." />
 */
import { computed, ref } from "vue";

interface Props {
  /** The description */
  text: string;
}

const props = defineProps<Props>();

/**
 * Past this many characters the text may not fit in its two lines at the
 * lead's width (680px): the toggle is offered. Counting characters keeps it
 * predictable and avoids measuring the DOM.
 */
const LONG_TEXT_CHARS = 160;

const isExpanded = ref(false);

const isLong = computed(() => props.text.length > LONG_TEXT_CHARS);
const isClamped = computed(() => isLong.value && !isExpanded.value);

function toggleExpanded() {
  isExpanded.value = !isExpanded.value;
}
</script>

<template>
  <div class="video-description" data-testid="video-description">
    <p
      :class="['video-description__text', { 'video-description--clamped': isClamped }]"
      data-testid="video-description-text"
    >
      {{ text }}
    </p>
    <button
      v-if="isLong"
      type="button"
      class="video-description__toggle"
      :aria-expanded="isExpanded"
      data-testid="video-description-toggle"
      @click="toggleExpanded"
    >
      {{ isExpanded ? "Less" : "More" }}
    </button>
  </div>
</template>

<style scoped>
/* Same width as the player, so the lines stay readable on wide screens. */
.video-description {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  max-width: 680px;
}

.video-description__text {
  margin: 0;
  color: var(--color-chip-theme-text);
  font-size: 16px;
  line-height: 22px;
}

.video-description--clamped {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.video-description__toggle {
  padding: 0;
  border: none;
  background: none;
  color: var(--color-primary-dark);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.video-description__toggle:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
</style>
