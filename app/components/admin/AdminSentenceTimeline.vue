<script setup lang="ts">
/**
 * AdminSentenceTimeline — the open sentence among its neighbours, with the
 * playhead. Its edges can be dragged, or moved with the arrow keys.
 *
 * @example
 * <AdminSentenceTimeline :entries="entries" selected-key="0-3" :current-time="12.4" @change="setTimes" />
 */
import { computed, ref, watch } from "vue";
import type { SentenceEntry } from "~/types/transcript";
import {
  moveEdge,
  rangeAround,
  rangeTicks,
  toPercent,
  visibleSentences,
  type TimeRange,
} from "~/utils/timeline";

interface Props {
  entries: readonly SentenceEntry[];
  selectedKey: string;
  /** Position of the video, in seconds */
  currentTime: number;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  /** Fired while an edge moves, with the new times */
  change: [times: TimeRange];
}>();

const EDGES = [
  { key: "start", label: "Start of the sentence" },
  { key: "end", label: "End of the sentence" },
] as const;
const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -0.1,
  ArrowDown: -0.1,
  ArrowRight: 0.1,
  ArrowUp: 0.1,
};

const track = ref<HTMLElement | null>(null);
const draggedEdge = ref<keyof TimeRange | null>(null);
// Last valid times: the timeline keeps them while a wrong value is typed.
const times = ref<TimeRange | null>(null);
const range = ref<TimeRange>({ start: 0, end: 1 });

const selected = computed(() => props.entries.find((entry) => entry.key === props.selectedKey));
const others = computed(() =>
  visibleSentences(props.entries, range.value).filter((entry) => entry.key !== props.selectedKey),
);
const isPlayheadVisible = computed(
  () => props.currentTime >= range.value.start && props.currentTime <= range.value.end,
);

watch(
  [() => props.selectedKey, () => selected.value?.sentence.start, () => selected.value?.sentence.end],
  ([key, start, end], [previousKey]) => {
    const isValid = typeof start === "number" && typeof end === "number" && end > start;
    if (key !== previousKey) times.value = null;
    if (!isValid) return;
    times.value = { start, end };
    // The scale must not change under the pointer.
    if (!draggedEdge.value) range.value = rangeAround(start, end);
  },
  { immediate: true },
);

function blockStyle({ start, end }: TimeRange) {
  const left = Math.max(0, toPercent(start, range.value));
  const right = Math.min(100, toPercent(end, range.value));
  return { left: `${left}%`, width: `${right - left}%` };
}

function handlePointerDown(event: PointerEvent, edge: keyof TimeRange) {
  draggedEdge.value = edge;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
}

function handlePointerMove(event: PointerEvent) {
  if (!draggedEdge.value || !times.value || !track.value) return;
  const { left, width } = track.value.getBoundingClientRect();
  const { start, end } = range.value;
  const time = start + ((event.clientX - left) / width) * (end - start);
  emit("change", moveEdge(times.value, draggedEdge.value, time));
}

function handlePointerUp() {
  draggedEdge.value = null;
  if (times.value) range.value = rangeAround(times.value.start, times.value.end);
}

function handleKeydown(event: KeyboardEvent, edge: keyof TimeRange) {
  const step = KEY_STEPS[event.key];
  if (!step || !times.value) return;
  event.preventDefault();
  emit("change", moveEdge(times.value, edge, times.value[edge] + step));
}
</script>

<template>
  <p v-if="!times" class="timeline__empty" data-testid="timeline-empty">
    This sentence has no valid timestamps yet.
  </p>
  <div v-else ref="track" class="timeline" data-testid="timeline">
    <div
      v-for="entry in others"
      :key="entry.key"
      class="timeline__block"
      :style="blockStyle(entry)"
      data-testid="timeline-block"
    >
      {{ entry.number }}
    </div>
    <div class="timeline__block timeline__block--selected" :style="blockStyle(times)">
      {{ selected?.number }}
    </div>
    <div
      v-for="edge in EDGES"
      :key="edge.key"
      class="timeline__handle"
      role="slider"
      tabindex="0"
      :aria-label="edge.label"
      :aria-valuemin="edge.key === 'start' ? 0 : times.start"
      :aria-valuemax="edge.key === 'start' ? times.end : undefined"
      :aria-valuenow="times[edge.key]"
      :aria-valuetext="`${times[edge.key]} seconds`"
      :style="{ left: `${toPercent(times[edge.key], range)}%` }"
      :data-testid="`timeline-${edge.key}`"
      @pointerdown="handlePointerDown($event, edge.key)"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      @pointercancel="handlePointerUp"
      @keydown="handleKeydown($event, edge.key)"
    />
    <div
      v-if="isPlayheadVisible"
      class="timeline__playhead"
      :style="{ left: `${toPercent(currentTime, range)}%` }"
      data-testid="timeline-playhead"
    />
    <span
      v-for="tick in rangeTicks(range)"
      :key="tick"
      class="timeline__tick"
      :style="{ left: `${toPercent(tick, range)}%` }"
    >
      {{ tick }}
    </span>
  </div>
</template>

<style scoped>
.timeline {
  position: relative;
  height: 84px;
  border-radius: 8px;
  background-color: var(--color-background);
  overflow: hidden;
}

.timeline__empty {
  color: var(--color-text-light);
  font-size: 14px;
}

.timeline__block {
  position: absolute;
  top: 10px;
  height: 44px;
  border-radius: 4px;
  background-color: var(--color-chip-theme);
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 44px;
  text-align: center;
  overflow: hidden;
}

.timeline__block--selected {
  background-color: var(--color-primary-dark);
  color: var(--color-bg);
}

/* Wide enough to be grabbed; only its middle is drawn. */
.timeline__handle {
  position: absolute;
  top: 4px;
  width: 20px;
  height: 56px;
  margin-left: -10px;
  cursor: ew-resize;
  touch-action: none;
}

.timeline__handle::after {
  content: "";
  position: absolute;
  inset: 0 7px;
  border-radius: 3px;
  background-color: var(--color-text-primary);
}

.timeline__handle:focus-visible {
  border-radius: 6px;
  outline: 2px solid var(--color-primary);
}

.timeline__playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background-color: var(--color-error);
  pointer-events: none;
}

.timeline__tick {
  position: absolute;
  bottom: 4px;
  padding-left: 4px;
  color: var(--color-text-light);
  font-size: 12px;
  line-height: 16px;
  pointer-events: none;
}
</style>
