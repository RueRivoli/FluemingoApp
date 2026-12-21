<template>
  <strong class="phrase-chip"><slot /></strong>
</template>

<style scoped>
.phrase-chip {
  display: inline-block;
  padding: 0.0625rem 0.625rem;
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--color-primary) 18%, transparent);
  color: var(--color-text);
  font-weight: 600;
  white-space: nowrap;
}
</style>
