<script setup lang="ts">
/**
 * AdminUnitPanel — fields and tools of the unit selected in AdminUnitsEditor.
 *
 * @example
 * <AdminUnitPanel v-model="unit" language="en" :confidence="null" can-merge @insert="insertAt" />
 */
import { computed, ref } from "vue";
import BaseSmallButton from "~/components/base/BaseSmallButton.vue";
import BaseTextField from "~/components/base/BaseTextField.vue";
import type { TranscriptUnit } from "~/types/transcript";
import { noteKey, translationKey } from "~/utils/subtitles";
import { setToCorrect, setUnitField } from "~/utils/transcriptUnits";
import type { UnitConfidence } from "~/utils/unitConfidence";

interface Props {
  /** Language code of the translation and note shown */
  language: string;
  confidence: UnitConfidence | null;
  /** Whether there is a unit after this one */
  canMerge?: boolean;
}

const props = withDefaults(defineProps<Props>(), { canMerge: false });

const unit = defineModel<TranscriptUnit>({ required: true });

const emit = defineEmits<{
  /** Add a unit before (0) or after (1) this one */
  insert: [offset: 0 | 1];
  split: [];
  merge: [];
  delete: [];
}>();

const FIELDS = [
  { key: "text", label: "Text" },
  { key: "type", label: "Type" },
  { key: "basis", label: "Base form" },
] as const;

const panel = ref<HTMLElement | null>(null);

const confidenceLabel = computed(() => {
  if (!props.confidence) return "";
  const { value, isExact } = props.confidence;
  return `Confidence ${isExact ? "" : "≥ "}${value.toFixed(2)}`;
});
const translationField = computed(() => translationKey(props.language));
const noteField = computed(() => noteKey(props.language));
const canSplit = computed(() => /\S\s+\S/.test(unit.value.text));
const isToCorrect = computed(() => unit.value.toCorrect === true);

function fieldValue(key: string): string {
  const value = unit.value[key];
  return typeof value === "string" ? value : "";
}

function setField(key: string, value: string) {
  unit.value = setUnitField(unit.value, key, value);
}

/** Puts the cursor in the text of the unit. */
function focusText() {
  panel.value?.querySelector("input")?.focus();
}

defineExpose({ focusText });
</script>

<template>
  <div ref="panel" class="unit-panel" data-testid="unit-panel">
    <header class="unit-panel__header">
      <h4 class="unit-panel__title">{{ unit.text || "New unit" }}</h4>
      <span
        v-if="confidenceLabel"
        :class="['unit-confidence', { 'unit-confidence--low': confidence?.isLow }]"
        title="≥: the transcript only keeps the exact value of its least certain word"
        data-testid="unit-confidence"
      >
        {{ confidenceLabel }}
      </span>
      <BaseSmallButton
        class="unit-panel__mark"
        :pressed="isToCorrect"
        title='Adds "toCorrect": true to the unit'
        data-testid="unit-to-correct"
        @click="unit = setToCorrect(unit, !isToCorrect)"
      >
        Mark as to be corrected
      </BaseSmallButton>
    </header>
    <div class="unit-panel__fields">
      <BaseTextField
        v-for="field in FIELDS"
        :key="field.key"
        :label="field.label"
        :model-value="fieldValue(field.key)"
        :data-testid="`unit-${field.key}`"
        @update:model-value="setField(field.key, $event)"
      />
    </div>
    <BaseTextField
      label="Translation"
      :lang="language"
      :model-value="fieldValue(translationField)"
      data-testid="unit-translation"
      @update:model-value="setField(translationField, $event)"
    />
    <BaseTextField
      label="Note"
      multiline
      :lang="language"
      :model-value="fieldValue(noteField)"
      data-testid="unit-note"
      @update:model-value="setField(noteField, $event)"
    />
    <div class="unit-panel__actions">
      <BaseSmallButton data-testid="unit-add-before" @click="emit('insert', 0)">
        Add unit before
      </BaseSmallButton>
      <BaseSmallButton data-testid="unit-add-after" @click="emit('insert', 1)">
        Add unit after
      </BaseSmallButton>
      <BaseSmallButton
        :disabled="!canSplit"
        title="One unit per word, to translate again"
        data-testid="unit-split"
        @click="emit('split')"
      >
        Split into words
      </BaseSmallButton>
      <BaseSmallButton :disabled="!canMerge" data-testid="unit-merge" @click="emit('merge')">
        Merge with next
      </BaseSmallButton>
      <BaseSmallButton data-testid="unit-delete" @click="emit('delete')">Delete unit</BaseSmallButton>
    </div>
  </div>
</template>

<style scoped>
.unit-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 8px;
  background-color: var(--color-bg-muted);
}

.unit-panel__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.unit-panel__title {
  font-size: 15px;
  font-weight: 600;
}

.unit-panel__mark {
  margin-left: auto;
}

.unit-panel__fields,
.unit-panel__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.unit-panel__fields {
  gap: 12px;
}

.unit-panel__fields > * {
  min-width: 140px;
}

.unit-confidence {
  flex-shrink: 0;
  padding: 4px 8px;
  border-radius: 6px;
  background-color: var(--color-chip-theme);
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
}

.unit-confidence--low {
  background-color: var(--color-danger-pastel);
}
</style>
