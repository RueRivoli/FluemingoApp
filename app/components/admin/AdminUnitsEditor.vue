<script setup lang="ts">
/**
 * AdminUnitsEditor — units of a sentence as chips. The selected one can be
 * edited, marked as to be corrected, split, merged or deleted, and a new one
 * added on either side of it.
 *
 * @example
 * <AdminUnitsEditor v-model="units" :sentence="sentence" language="en" />
 */
import { computed, nextTick, ref } from "vue";
import AdminUnitPanel from "~/components/admin/AdminUnitPanel.vue";
import BaseSmallButton from "~/components/base/BaseSmallButton.vue";
import type { TranscriptSentence, TranscriptUnit } from "~/types/transcript";
import { findMissingUnits, insertUnit, mergeWithNext, splitUnit } from "~/utils/transcriptUnits";
import { unitConfidences } from "~/utils/unitConfidence";

interface Props {
  /** The sentence the units come from */
  sentence: TranscriptSentence;
  /** Language code of the translations and notes shown */
  language: string;
}

const props = defineProps<Props>();

const units = defineModel<TranscriptUnit[]>({ required: true });

const selectedIndex = ref(0);
const panel = ref<InstanceType<typeof AdminUnitPanel> | null>(null);

const selectedUnit = computed(() => units.value[selectedIndex.value] ?? null);
const missingUnits = computed(() => findMissingUnits(props.sentence.text, units.value));
const confidences = computed(() => unitConfidences(props.sentence, units.value));

function chipClass(unit: TranscriptUnit, index: number) {
  return {
    "unit-chip--selected": index === selectedIndex.value,
    "unit-chip--check": confidences.value[index]?.isLow,
    "unit-chip--punctuation": unit.punctuation === true,
  };
}

function replaceUnit(updated: TranscriptUnit) {
  units.value = units.value.map((unit, index) => (index === selectedIndex.value ? updated : unit));
}

async function insertAt(index: number) {
  units.value = insertUnit(props.sentence.text, units.value, index);
  selectedIndex.value = index;
  await nextTick();
  panel.value?.focusText();
}

function deleteUnit() {
  const remaining = units.value.filter((_unit, index) => index !== selectedIndex.value);
  units.value = remaining;
  selectedIndex.value = Math.max(0, Math.min(selectedIndex.value, remaining.length - 1));
}
</script>

<template>
  <section class="units-editor" aria-label="Units">
    <h3 class="units-editor__title">
      Units <span class="units-editor__count">{{ units.length }}</span>
    </h3>
    <p v-if="missingUnits.length" class="units-editor__warning" role="status" data-testid="units-missing">
      Not found in the sentence, so learners will not see them: {{ missingUnits.join(" · ") }}
    </p>
    <div v-if="units.length" class="units-editor__chips">
      <!-- Units have no id and repeat ("vous" twice): their position is their identity. -->
      <button
        v-for="(unit, index) in units"
        :key="index"
        type="button"
        :class="['unit-chip', chipClass(unit, index)]"
        :aria-pressed="index === selectedIndex"
        data-testid="unit-chip"
        @click="selectedIndex = index"
      >
        {{ unit.text || "…" }}
        <i
          v-if="unit.toCorrect === true"
          class="fa-solid fa-flag unit-chip__flag"
          role="img"
          aria-label="to be corrected"
          data-testid="unit-chip-flag"
        />
      </button>
    </div>

    <AdminUnitPanel
      v-if="selectedUnit"
      ref="panel"
      :model-value="selectedUnit"
      :language="language"
      :confidence="confidences[selectedIndex] ?? null"
      :can-merge="selectedIndex < units.length - 1"
      @update:model-value="replaceUnit"
      @insert="insertAt(selectedIndex + $event)"
      @split="units = splitUnit(units, selectedIndex)"
      @merge="units = mergeWithNext(sentence.text, units, selectedIndex)"
      @delete="deleteUnit"
    />
    <BaseSmallButton v-else class="units-editor__add" data-testid="unit-add" @click="insertAt(0)">
      Add unit
    </BaseSmallButton>
  </section>
</template>

<style scoped>
.units-editor {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.units-editor__title {
  font-size: 16px;
  font-weight: 600;
}

.units-editor__count {
  margin-left: 4px;
  color: var(--color-text-light);
  font-size: 14px;
  font-weight: 400;
}

.units-editor__warning {
  padding: 10px 12px;
  border-radius: 8px;
  background-color: var(--color-secondary-pastel);
  font-size: 14px;
}

.units-editor__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.units-editor__add {
  align-self: flex-start;
}

.unit-chip {
  padding: 7px 12px;
  border: 1px solid var(--color-word-text-faint);
  border-radius: 8px;
  background-color: var(--color-bg);
  color: var(--color-text-primary);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  line-height: 18px;
  cursor: pointer;
}

.unit-chip--punctuation {
  padding-inline: 8px;
  border-color: var(--color-chip-theme);
  background-color: var(--color-chip-theme);
  color: var(--color-chip-theme-text);
}

.unit-chip--check {
  border-color: var(--color-danger);
  background-color: var(--color-danger-pastel);
}

.unit-chip--selected {
  border-color: var(--color-primary-dark);
  background-color: var(--color-primary-dark);
  color: var(--color-bg);
}

.unit-chip__flag {
  margin-left: 4px;
  font-size: 11px;
}

.unit-chip:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
</style>
