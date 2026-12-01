<script setup lang="ts">
defineProps<{
  label: string
  hint?: string
  required?: boolean
  type?: string
  example?: string
}>()
</script>

<template>
  <span
    class="inline-flex items-baseline gap-1 rounded bg-elevated px-1.5 text-[0.85em] text-toned align-baseline"
  >
    <span>{{ label }}<span v-if="required" class="text-muted" title="Обязательное поле">*</span></span>
    <span v-if="hint" class="text-muted">{{ hint }}</span>
    <span v-if="example" class="text-muted">напр. {{ example }}</span>
  </span>
</template>
