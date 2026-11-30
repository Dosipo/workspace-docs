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
    class="inline-flex items-center gap-1.5 px-2 py-0.5 my-0.5 rounded border border-primary/25 bg-primary/5 text-xs text-highlighted font-normal align-middle"
  >
    <UIcon name="i-lucide-pencil-line" class="size-3 text-muted shrink-0" />
    <span class="font-medium text-highlighted">{{ label }}</span>
    <span v-if="required" class="text-error-highlighted text-[11px]" title="Обязательное поле">*</span>
    <span v-if="hint" class="text-muted text-[11px]">({{ hint }})</span>
    <span v-if="example" class="text-muted/70 text-[10px] font-mono">напр. {{ example }}</span>
  </span>
</template>
