<script setup lang="ts">
/**
 * AdminMessage — centered message replacing the content of a back-office page:
 * empty list, error, access denied. The slot holds the action.
 *
 * @example
 * <AdminMessage icon="fa-regular fa-inbox" title="No Spanish videos yet" />
 */
interface Props {
  /** Font Awesome classes */
  icon: string;
  title: string;
  text?: string;
  tone?: "neutral" | "error";
}

withDefaults(defineProps<Props>(), { text: "", tone: "neutral" });
</script>

<template>
  <div class="admin-message" :role="tone === 'error' ? 'alert' : undefined" data-testid="admin-message">
    <span
      :class="['admin-message__icon', `admin-message__icon--${tone}`, icon]"
      aria-hidden="true"
    />
    <h2 class="admin-message__title">{{ title }}</h2>
    <p v-if="text" class="admin-message__text">{{ text }}</p>
    <div v-if="$slots.default" class="admin-message__action"><slot /></div>
  </div>
</template>

<style scoped>
.admin-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 96px 24px;
  text-align: center;
}

.admin-message__icon {
  color: var(--color-text-light);
  font-size: 40px;
}

.admin-message__icon--error {
  color: var(--color-error);
}

.admin-message__title {
  font-size: 24px;
  font-weight: 600;
}

.admin-message__text {
  max-width: 460px;
  color: var(--color-text-light);
}

.admin-message__action {
  margin-top: 12px;
}
</style>
