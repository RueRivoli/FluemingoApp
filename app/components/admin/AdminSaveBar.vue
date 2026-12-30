<script setup lang="ts">
/**
 * AdminSaveBar — state of the unsaved changes, with Discard and Save.
 * The slot takes other tools, shown before them.
 *
 * @example
 * <AdminSaveBar :change-count="2" :error-count="0" :saving="false" @save="save" @discard="discard" />
 */
import { computed } from "vue";
import BaseButton from "~/components/base/BaseButton.vue";
import BaseSmallButton from "~/components/base/BaseSmallButton.vue";

interface Props {
  /** Edited sentences not saved yet */
  changeCount: number;
  /** Edited sentences that cannot be saved as they are */
  errorCount: number;
  saving?: boolean;
  /** The last change was saved */
  saved?: boolean;
}

const props = withDefaults(defineProps<Props>(), { saving: false, saved: false });

const emit = defineEmits<{
  save: [];
  discard: [];
}>();

const isDirty = computed(() => props.changeCount > 0 || props.errorCount > 0);
const status = computed(() => {
  if (props.saving) return "Saving…";
  if (props.errorCount > 0) {
    return `${props.errorCount} ${props.errorCount === 1 ? "error" : "errors"} to fix`;
  }
  if (props.changeCount > 0) {
    return `${props.changeCount} unsaved ${props.changeCount === 1 ? "change" : "changes"}`;
  }
  return props.saved ? "Saved" : "No changes";
});
</script>

<template>
  <div class="save-bar">
    <span class="save-bar__status" role="status" data-testid="save-status">{{ status }}</span>
    <slot />
    <BaseSmallButton :disabled="!isDirty || saving" data-testid="save-discard" @click="emit('discard')">
      Discard
    </BaseSmallButton>
    <BaseButton
      :disabled="changeCount === 0 || errorCount > 0 || saving"
      data-testid="save-submit"
      @click="emit('save')"
    >
      Save changes
    </BaseButton>
  </div>
</template>

<style scoped>
.save-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.save-bar__status {
  color: var(--color-text-muted);
  font-size: 14px;
}
</style>
