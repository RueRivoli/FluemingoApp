<script setup lang="ts">
/**
 * AdminSentenceJson — the sentence as raw JSON, for the fields the form does
 * not show. The model only changes when the JSON is a valid sentence.
 *
 * @example
 * <AdminSentenceJson v-model="sentence" v-model:error="jsonError" />
 */
import { ref, watch } from "vue";
import BaseCopyButton from "~/components/base/BaseCopyButton.vue";
import BaseSmallButton from "~/components/base/BaseSmallButton.vue";
import type { TranscriptSentence } from "~/types/transcript";
import { parseSentence } from "~/utils/transcriptEditor";

const sentence = defineModel<TranscriptSentence>({ required: true });
/** Why the text is not a valid sentence; null when it is */
const error = defineModel<string | null>("error", { required: true });

const INDENT = 2;

function format(value: TranscriptSentence): string {
  return JSON.stringify(value, null, INDENT);
}

const text = ref(format(sentence.value));

// Changed elsewhere (timeline, Discard): show it. When the text already says
// the same thing it is our own update, and it must not be reformatted while typing.
watch([sentence, error], ([value, problem]) => {
  if (problem !== null) return;
  const typed = parseSentence(text.value).sentence;
  if (!typed || format(typed) !== format(value)) text.value = format(value);
});

function handleInput() {
  const parsed = parseSentence(text.value);
  error.value = parsed.error;
  if (!parsed.sentence) return;
  sentence.value = parsed.sentence;
}
</script>

<template>
  <div class="sentence-json">
    <textarea
      v-model="text"
      class="sentence-json__input"
      aria-label="JSON of the sentence"
      :aria-invalid="error !== null"
      spellcheck="false"
      wrap="off"
      rows="26"
      data-testid="sentence-json"
      @input="handleInput"
    />
    <div class="sentence-json__footer">
      <p
        :class="['sentence-json__status', { 'sentence-json__status--error': error }]"
        role="status"
        data-testid="sentence-json-status"
      >
        {{ error ?? "Valid JSON. Only this sentence is shown." }}
      </p>
      <BaseSmallButton :disabled="error !== null" data-testid="sentence-json-format" @click="text = format(sentence)">
        Format
      </BaseSmallButton>
      <BaseCopyButton :get-text="() => text" data-testid="sentence-json-copy">Copy</BaseCopyButton>
    </div>
  </div>
</template>

<style scoped>
.sentence-json {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sentence-json__input {
  width: 100%;
  padding: 14px;
  border: 1px solid var(--color-word-text-faint);
  border-radius: 8px;
  background-color: var(--color-bg-muted);
  color: var(--color-text-primary);
  font-family: ui-monospace, "Roboto Mono", Menlo, monospace;
  font-size: 13px;
  line-height: 22px;
  resize: vertical;
}

.sentence-json__input:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.sentence-json__input[aria-invalid="true"] {
  border: 2px solid var(--color-error);
}

.sentence-json__footer {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sentence-json__status {
  flex: 1;
  color: var(--color-text-light);
  font-size: 14px;
}

.sentence-json__status--error {
  color: var(--color-text-primary);
  font-weight: 500;
}
</style>
