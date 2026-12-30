<script setup lang="ts">
/**
 * AdminTranscriptEditor — corrects the transcript of a video: the video on the
 * left, the sentences on the right.
 *
 * @example
 * <AdminTranscriptEditor :video="video" language="fr" />
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { onBeforeRouteLeave } from "#imports";
import AdminMessage from "~/components/admin/AdminMessage.vue";
import AdminSaveBar from "~/components/admin/AdminSaveBar.vue";
import AdminSentenceEditor from "~/components/admin/AdminSentenceEditor.vue";
import AdminTranscriptList from "~/components/admin/AdminTranscriptList.vue";
import AdminVideoPanel from "~/components/admin/AdminVideoPanel.vue";
import BaseCopyButton from "~/components/base/BaseCopyButton.vue";
import PageTitle from "~/components/PageTitle.vue";
import { useTranscriptEditor } from "~/composables/useTranscriptEditor";
import * as adminContentService from "~/services/adminContentService";
import type { AdminVideo } from "~/types/admin";
import { adminListPath, adminVideoPath } from "~/utils/adminContent";
import type { TargetLanguage } from "~/utils/languages";
import type { TimeRange } from "~/utils/timeline";

interface Props {
  video: AdminVideo;
  language: TargetLanguage;
}

const props = defineProps<Props>();

const LEAVE_MESSAGE = "Leave without saving your changes?";

const {
  entries, order, selectedKey, selected, risks, problems, jsonError, changeCount, canSave,
  load, setOrder, select, update, discard, original, buildContent, markSaved,
} = useTranscriptEditor();

const currentTime = ref(0);
const isCollapsed = ref(false);
const videoPanel = ref<InstanceType<typeof AdminVideoPanel> | null>(null);
const isSaving = ref(false);
const isSaved = ref(false);
const saveError = ref<string | null>(null);

const errorCount = computed(() => problems.value.size + (jsonError.value === null ? 0 : 1));
const isDirty = computed(() => changeCount.value > 0 || jsonError.value !== null);
const hasSentences = computed(() => entries.value.length > 0);

if (props.video.content) load(props.video.content);

/** The whole transcript with the edits, laid out as video.json in the content pipeline. */
function transcriptJson(): string {
  return JSON.stringify(buildContent(), null, 2);
}

function open(key: string) {
  // Opened again: the panel only moves the video when the sentence changes.
  if (key === selectedKey.value) videoPanel.value?.moveToSelected();
  if (select(key)) isCollapsed.value = false;
}

function setTimes(times: TimeRange) {
  if (selected.value) update({ ...selected.value.sentence, ...times });
}

async function save() {
  if (!canSave.value || isSaving.value) return;
  isSaving.value = true;
  saveError.value = null;
  const content = buildContent();
  try {
    await adminContentService.saveVideoContent(
      props.language, props.video.id, content, original.value,
    );
    markSaved(content);
    isSaved.value = true;
  } catch (error) {
    saveError.value =
      error instanceof adminContentService.TranscriptConflictError
        ? "Someone changed this transcript since you opened it. Copy your corrections, then reload the page."
        : "Your changes could not be saved. They are still here: try again.";
  } finally {
    isSaving.value = false;
  }
}

function warnBeforeUnload(event: BeforeUnloadEvent) {
  if (isDirty.value) event.preventDefault();
}

onBeforeRouteLeave(() => !isDirty.value || window.confirm(LEAVE_MESSAGE));
onMounted(() => window.addEventListener("beforeunload", warnBeforeUnload));
onBeforeUnmount(() => window.removeEventListener("beforeunload", warnBeforeUnload));
</script>

<template>
  <div>
    <div class="transcript-editor__top">
      <PageTitle
        :title="video.title"
        :crumbs="[
          { text: 'Content', href: adminListPath(language, 'videos') },
          { text: `Video ${video.id}`, href: adminVideoPath(language, video.id) },
        ]"
      />
      <AdminSaveBar
        :change-count="changeCount"
        :error-count="errorCount"
        :saving="isSaving"
        :saved="isSaved"
        class="mb-4"
        @save="save"
        @discard="discard"
      >
        <BaseCopyButton
          v-if="hasSentences"
          :get-text="transcriptJson"
          :disabled="errorCount > 0"
          title="The whole transcript, with your changes"
          data-testid="copy-transcript"
        >
          Copy full JSON
        </BaseCopyButton>
      </AdminSaveBar>
    </div>
    <p v-if="saveError" class="transcript-editor__error" role="alert" data-testid="save-error">
      {{ saveError }}
    </p>

    <!-- inert: nothing typed during a save can be lost when it ends. -->
    <div class="transcript-editor__columns" :inert="isSaving">
      <AdminVideoPanel
        ref="videoPanel"
        :video="video"
        :entries="entries"
        :selected="selected"
        class="transcript-editor__video"
        @time-update="currentTime = $event"
        @change-times="setTimes"
      />
      <AdminTranscriptList
        v-if="hasSentences"
        :order="order"
        :entries="entries"
        :selected-key="selectedKey"
        :collapsed="isCollapsed"
        :risks="risks"
        :problems="problems"
        class="transcript-editor__list"
        @update:order="setOrder"
        @select="open"
      >
        <AdminSentenceEditor
          v-if="selected"
          v-model:json-error="jsonError"
          :model-value="selected.sentence"
          :number="selected.number"
          :order="order"
          :risk="risks.get(selected.key)"
          :target-language="language"
          :current-time="currentTime"
          :problem="problems.get(selected.key)"
          @update:model-value="update"
          @close="isCollapsed = true"
        />
      </AdminTranscriptList>
      <AdminMessage
        v-else
        icon="fa-regular fa-closed-captioning"
        title="No transcript yet"
        text="Run the video pipeline to create the sentences, then edit them here."
        class="transcript-editor__list rounded-xl bg-bg"
      />
    </div>
  </div>
</template>

<style scoped>
.transcript-editor__top {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0 16px;
}

.transcript-editor__error {
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 8px;
  background-color: var(--color-danger-pastel);
}

.transcript-editor__columns {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

@media (min-width: 1100px) {
  .transcript-editor__columns {
    flex-direction: row;
    align-items: flex-start;
  }

  /* The video stays in view while the sentences scroll. */
  .transcript-editor__video {
    position: sticky;
    top: 16px;
    flex: 0 0 440px;
  }

  .transcript-editor__list {
    flex: 1;
    min-width: 0;
  }
}
</style>
