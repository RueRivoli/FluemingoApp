<script setup lang="ts">
/**
 * AdminSentenceEditor — the open sentence of the transcript editor: why it
 * should be reviewed, then its form or its JSON.
 *
 * @example
 * <AdminSentenceEditor v-model="sentence" v-model:json-error="jsonError" order="confidence" :number="25" target-language="fr" :current-time="0" @close="close" />
 */
import { computed, ref } from "vue";
import AdminConfidenceBadge from "~/components/admin/AdminConfidenceBadge.vue";
import AdminSentenceForm from "~/components/admin/AdminSentenceForm.vue";
import AdminSentenceJson from "~/components/admin/AdminSentenceJson.vue";
import AdminTimestampBadge from "~/components/admin/AdminTimestampBadge.vue";
import BaseSegmentedControl from "~/components/base/BaseSegmentedControl.vue";
import type { SentenceOrder, TranscriptSentence } from "~/types/transcript";
import { LANGUAGE_NAMES } from "~/utils/languages";
import { DEFAULT_TRANSLATION_LANGUAGE } from "~/utils/subtitles";
import { sentenceDuration } from "~/utils/transcriptEditor";
import type { TimestampRisk } from "~/utils/timestampRisk";

interface Props {
  /** Position of the sentence in the video, from 1 */
  number: number;
  /** Language of the video */
  targetLanguage: string;
  /** What is reviewed: the text, the timestamps, or both in the order of the video */
  order: SentenceOrder;
  /** How likely the timestamps are wrong */
  risk?: TimestampRisk;
  /** Position of the video, in seconds */
  currentTime: number;
  /** What must be fixed before saving */
  problem?: string;
}

const props = withDefaults(defineProps<Props>(), { risk: undefined, problem: "" });

const sentence = defineModel<TranscriptSentence>({ required: true });
const jsonError = defineModel<string | null>("jsonError", { required: true });

const emit = defineEmits<{
  /** Fired when the title is clicked, to close the sentence */
  close: [];
}>();

const VIEWS = [
  { value: "form", label: "Form" },
  { value: "json", label: "JSON" },
] as const;
type View = (typeof VIEWS)[number]["value"];

const currentView = ref<View>("form");
const languages = Object.keys(LANGUAGE_NAMES).filter((code) => code !== props.targetLanguage);
const language = ref(
  languages.includes(DEFAULT_TRANSLATION_LANGUAGE)
    ? DEFAULT_TRANSLATION_LANGUAGE
    : (languages[0] ?? ""),
);

const view = computed<View>({
  get: () => currentView.value,
  // The form cannot show an invalid sentence: fix the JSON first.
  set: (next) => {
    if (jsonError.value === null) currentView.value = next;
  },
});
const meta = computed(() => {
  const duration = sentenceDuration(sentence.value);
  const { speaker } = sentence.value;
  return [
    duration === null ? "" : `${duration} s`,
    typeof speaker === "number" ? `Speaker ${speaker}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
});
const isTimestampShown = computed(
  () =>
    props.order === "timestamps" || (props.order === "video" && props.risk?.level === "high"),
);
const timestampHint = computed(() => {
  if (!isTimestampShown.value || !props.risk || props.risk.level === "low") return "";
  const { reason } = props.risk;
  return `Check the start and the end${reason ? `: ${reason}` : ""}.`;
});
const wordsHint = computed(() => {
  if (props.order === "timestamps") return "";
  const words = sentence.value.wordsToCheck ?? [];
  if (!words.length) return "";
  return `Check ${words.map((word) => `“${word}”`).join(", ")}: the transcription is not sure.`;
});
</script>

<template>
  <section class="sentence-editor" :aria-label="`Sentence ${number}`" data-testid="sentence-editor">
    <header class="sentence-editor__header">
      <h2 class="sentence-editor__title">
        <button
          type="button"
          class="sentence-editor__toggle"
          aria-expanded="true"
          :disabled="jsonError !== null"
          :title="jsonError === null ? 'Close the sentence' : 'Fix the JSON before closing'"
          data-testid="sentence-close"
          @click="emit('close')"
        >
          Sentence {{ number }}
          <i class="fa-solid fa-chevron-up sentence-editor__chevron" aria-hidden="true" />
        </button>
      </h2>
      <AdminTimestampBadge v-if="isTimestampShown && risk" :level="risk.level" />
      <AdminConfidenceBadge v-if="order !== 'timestamps'" :sentence="sentence" detailed />
      <span class="sentence-editor__meta" data-testid="sentence-meta">{{ meta }}</span>
      <BaseSegmentedControl
        v-model="view"
        label="Editor view"
        :options="VIEWS"
        muted
        data-testid="sentence-view"
      />
    </header>
    <p
      v-if="timestampHint"
      class="sentence-editor__hint sentence-editor__hint--time"
      data-testid="sentence-timestamp-hint"
    >
      {{ timestampHint }}
    </p>
    <p v-if="wordsHint" class="sentence-editor__hint" data-testid="sentence-hint">
      {{ wordsHint }}
    </p>
    <AdminSentenceForm
      v-if="view === 'form'"
      v-model="sentence"
      v-model:language="language"
      :languages="languages"
      :target-language="targetLanguage"
      :current-time="currentTime"
      :problem="problem"
    />
    <template v-else>
      <p v-if="problem && !jsonError" class="sentence-editor__hint" role="alert">{{ problem }}</p>
      <AdminSentenceJson v-model="sentence" v-model:error="jsonError" />
    </template>
  </section>
</template>

<style scoped>
.sentence-editor {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  border: 2px solid var(--color-primary-dark);
  border-radius: 12px;
  background-color: var(--color-bg);
}

.sentence-editor__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.sentence-editor__title {
  font-size: 18px;
  font-weight: 600;
}

.sentence-editor__toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  /* Larger target, title still aligned with the fields. */
  margin-left: -8px;
  padding: 0 8px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.sentence-editor__toggle:hover:not(:disabled) {
  background-color: var(--color-bg-muted);
}

.sentence-editor__toggle:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.sentence-editor__toggle:disabled {
  cursor: not-allowed;
}

.sentence-editor__chevron {
  color: var(--color-text-light);
  font-size: 12px;
}

.sentence-editor__meta {
  flex: 1;
  color: var(--color-text-light);
  font-size: 13px;
}

.sentence-editor__hint {
  padding: 10px 12px;
  border-radius: 8px;
  background-color: var(--color-danger-pastel);
  font-size: 14px;
}

.sentence-editor__hint--time {
  background-color: var(--color-secondary-pastel);
}
</style>
