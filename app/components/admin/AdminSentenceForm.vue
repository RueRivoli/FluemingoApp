<script setup lang="ts">
/**
 * AdminSentenceForm — timestamps, text, translations and units of a sentence.
 *
 * @example
 * <AdminSentenceForm v-model="sentence" v-model:language="lang" :languages="['en']" target-language="fr" :current-time="12" />
 */
import { computed } from "vue";
import AdminUnitsEditor from "~/components/admin/AdminUnitsEditor.vue";
import BaseSelect from "~/components/base/BaseSelect.vue";
import BaseSmallButton from "~/components/base/BaseSmallButton.vue";
import BaseTextField from "~/components/base/BaseTextField.vue";
import type { TranscriptSentence, TranscriptUnit } from "~/types/transcript";
import { languageName } from "~/utils/languages";
import { translationKey } from "~/utils/subtitles";
import { roundTime, sentenceDuration } from "~/utils/transcriptEditor";

interface Props {
  /** Codes of the translation languages */
  languages: readonly string[];
  /** Language of the video */
  targetLanguage: string;
  /** Position of the video, in seconds */
  currentTime: number;
  /** What must be fixed before saving */
  problem?: string;
}

const props = withDefaults(defineProps<Props>(), { problem: "" });

const sentence = defineModel<TranscriptSentence>({ required: true });
/** Translation language shown */
const language = defineModel<string>("language", { required: true });

const TIME_FIELDS = [
  { key: "start", label: "Start (s)" },
  { key: "end", label: "End (s)" },
] as const;
type TimeKey = (typeof TIME_FIELDS)[number]["key"];

const languageOptions = computed(() =>
  props.languages.map((value) => ({ value, label: languageName(value) ?? value })),
);
const translation = computed(() => {
  const value = sentence.value[translationKey(language.value)];
  return typeof value === "string" ? value : "";
});
const areTimesInvalid = computed(() => !!props.problem && !sentenceDuration(sentence.value));

function patch(changes: Partial<TranscriptSentence>) {
  sentence.value = { ...sentence.value, ...changes };
}

function setTime(key: TimeKey, text: string) {
  // French keyboards type a comma. Number("") is 0: an empty field has no time.
  const value = Number(text.replace(",", "."));
  patch({ [key]: text.trim() === "" || Number.isNaN(value) ? null : value });
}
</script>

<template>
  <div class="sentence-form">
    <div class="sentence-form__times">
      <div v-for="field in TIME_FIELDS" :key="field.key" class="sentence-form__time">
        <!-- lazy: "65." must not be read as 65 while typing 65.9 -->
        <BaseTextField
          :label="field.label"
          inputmode="decimal"
          :invalid="areTimesInvalid"
          :model-value="String(sentence[field.key] ?? '')"
          lazy
          :data-testid="`sentence-${field.key}`"
          @update:model-value="setTime(field.key, $event)"
        />
        <BaseSmallButton
          :data-testid="`sentence-${field.key}-playhead`"
          @click="patch({ [field.key]: roundTime(currentTime) })"
        >
          Use playhead
        </BaseSmallButton>
      </div>
    </div>
    <p v-if="problem" class="sentence-form__problem" role="alert" data-testid="sentence-problem">
      {{ problem }}
    </p>
    <BaseTextField
      label="Sentence"
      multiline
      :lang="targetLanguage"
      :model-value="sentence.text"
      data-testid="sentence-text"
      @update:model-value="patch({ text: $event })"
    />
    <div class="sentence-form__translations">
      <h3 class="sentence-form__title">Translations</h3>
      <BaseSelect v-model="language" label="Language" :options="languageOptions" />
    </div>
    <BaseTextField
      label="Sentence translation"
      multiline
      :lang="language"
      :model-value="translation"
      data-testid="sentence-translation"
      @update:model-value="patch({ [translationKey(language)]: $event })"
    />
    <AdminUnitsEditor
      :model-value="sentence.units ?? []"
      :sentence="sentence"
      :language="language"
      @update:model-value="(units: TranscriptUnit[]) => patch({ units })"
    />
  </div>
</template>

<style scoped>
.sentence-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sentence-form__times {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sentence-form__time {
  display: flex;
  flex: 1 1 240px;
  align-items: flex-end;
  gap: 8px;
}

.sentence-form__problem {
  padding: 10px 12px;
  border-radius: 8px;
  background-color: var(--color-danger-pastel);
  font-size: 14px;
  font-weight: 500;
}

.sentence-form__translations {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sentence-form__title {
  font-size: 16px;
  font-weight: 600;
}
</style>
