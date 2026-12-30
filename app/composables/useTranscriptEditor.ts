import { computed, ref, shallowRef, type ComputedRef, type Ref } from "vue";
import type {
  SentenceEntry,
  SentenceOrder,
  TranscriptContent,
  TranscriptSentence,
} from "~/types/transcript";
import { applyEdits, sentenceProblem } from "~/utils/transcriptEditor";
import { timestampRisks, type TimestampRisk } from "~/utils/timestampRisk";
import { listSentences, orderSentences } from "~/utils/transcriptOrder";

export interface UseTranscriptEditorReturn {
  /** Sentences in the chosen order, with their unsaved edits */
  entries: ComputedRef<SentenceEntry[]>;
  order: Ref<SentenceOrder>;
  /** Key of the open sentence; null without sentences */
  selectedKey: Ref<string | null>;
  selected: ComputedRef<SentenceEntry | null>;
  /** How likely the timestamps of each sentence are wrong, by key, edits included */
  risks: ComputedRef<Map<string, TimestampRisk>>;
  /** Problem of each edited sentence that cannot be saved, by key */
  problems: ComputedRef<Map<string, string>>;
  /** Error of the JSON being typed; the last valid sentence is kept meanwhile */
  jsonError: Ref<string | null>;
  changeCount: ComputedRef<number>;
  canSave: ComputedRef<boolean>;
  /** Starts from a transcript, forgetting the edits */
  load: (content: TranscriptContent) => void;
  setOrder: (order: SentenceOrder) => void;
  /** Opens a sentence; refused while the JSON of the open one is invalid */
  select: (key: string) => boolean;
  update: (sentence: TranscriptSentence) => void;
  discard: () => void;
  /** The transcript the edits started from, to detect a conflict */
  original: Readonly<Ref<TranscriptContent>>;
  /** The transcript with the edits */
  buildContent: () => TranscriptContent;
  /** Marks a transcript as saved: the open sentence and the list stay in place */
  markSaved: (content: TranscriptContent) => void;
}

const EMPTY_TRANSCRIPT: TranscriptContent = { paragraphs: [] };

/**
 * State of the transcript editor: the original, the edited sentences and the
 * order of the list. The order is only computed on load and when the mode
 * changes, so a sentence never moves while it is being corrected.
 */
export function useTranscriptEditor(): UseTranscriptEditorReturn {
  const original = shallowRef<TranscriptContent>(EMPTY_TRANSCRIPT);
  // Replaced, never mutated, on each edit.
  const edits = shallowRef<ReadonlyMap<string, TranscriptSentence>>(new Map());
  const order = ref<SentenceOrder>("confidence");
  const orderedKeys = shallowRef<string[]>([]);
  const selectedKey = ref<string | null>(null);
  const jsonError = ref<string | null>(null);

  const originals = computed(
    () => new Map(listSentences(original.value).map((entry) => [entry.key, entry])),
  );
  function withEdits(entry: SentenceEntry): SentenceEntry {
    const sentence = edits.value.get(entry.key);
    if (!sentence) return entry;
    const { start, end } = entry.sentence;
    return {
      ...entry,
      sentence,
      areTimesEdited: sentence.start !== start || sentence.end !== end,
    };
  }

  const entries = computed(() =>
    orderedKeys.value.flatMap((key) => {
      const entry = originals.value.get(key);
      return entry ? [withEdits(entry)] : [];
    }),
  );
  const risks = computed(() => timestampRisks(entries.value));
  const selected = computed(
    () => entries.value.find((entry) => entry.key === selectedKey.value) ?? null,
  );
  const problems = computed(
    () =>
      new Map(
        [...edits.value].flatMap(([key, sentence]) => {
          const problem = sentenceProblem(sentence);
          return problem ? [[key, problem] as const] : [];
        }),
      ),
  );
  const changeCount = computed(() => edits.value.size);
  const canSave = computed(
    () => changeCount.value > 0 && problems.value.size === 0 && jsonError.value === null,
  );

  function sortKeys() {
    const current = [...originals.value.values()].map(withEdits);
    orderedKeys.value = orderSentences(current, order.value).map((entry) => entry.key);
  }

  function load(content: TranscriptContent) {
    original.value = content;
    edits.value = new Map();
    jsonError.value = null;
    sortKeys();
    selectedKey.value = orderedKeys.value[0] ?? null;
  }

  function setOrder(next: SentenceOrder) {
    order.value = next;
    sortKeys();
  }

  function select(key: string): boolean {
    if (jsonError.value !== null) return false;
    selectedKey.value = key;
    return true;
  }

  function update(sentence: TranscriptSentence) {
    const key = selectedKey.value;
    if (key === null) return;
    const next = new Map(edits.value);
    // Typing the original value back is not a change.
    const initial = originals.value.get(key)?.sentence;
    if (JSON.stringify(sentence) === JSON.stringify(initial)) next.delete(key);
    else next.set(key, sentence);
    edits.value = next;
  }

  function discard() {
    edits.value = new Map();
    jsonError.value = null;
  }

  function markSaved(content: TranscriptContent) {
    original.value = content;
    edits.value = new Map();
  }

  return {
    entries,
    order,
    selectedKey,
    selected,
    risks,
    problems,
    jsonError,
    changeCount,
    canSave,
    load,
    setOrder,
    select,
    update,
    discard,
    original,
    buildContent: () => applyEdits(original.value, edits.value),
    markSaved,
  };
}
