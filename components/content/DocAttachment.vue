<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    name: string
    size?: string
    ext?: string
    path?: string
  }>(),
  {
    size: 'PDF',
    ext: 'pdf',
    path: '#'
  }
)

const iconName = computed(() => {
  const ext = (props.ext || props.name.split('.').pop() || '').toLowerCase()
  if (['pdf'].includes(ext)) return 'i-lucide-file-text'
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'i-lucide-file-spreadsheet'
  if (['zip', 'rar', '7z', 'tar'].includes(ext)) return 'i-lucide-file-archive'
  if (['dwg', 'dxf', 'cad'].includes(ext)) return 'i-lucide-drafting-compass'
  return 'i-lucide-file'
})
</script>

<template>
  <div class="my-4 flex items-center justify-between rounded-lg border border-default p-3.5 bg-muted/15 max-w-xl">
    <div class="flex items-center gap-3 min-w-0">
      <div class="size-9 rounded-md bg-muted/30 flex items-center justify-center shrink-0 text-muted">
        <UIcon :name="iconName" class="size-5 text-muted" />
      </div>
      <div class="min-w-0">
        <div class="text-xs font-medium text-highlighted truncate leading-tight">
          {{ name }}
        </div>
        <div class="text-[11px] text-muted mt-0.5">
          {{ size }}
        </div>
      </div>
    </div>

    <UButton
      v-if="path && path !== '#'"
      :to="path"
      target="_blank"
      download
      icon="i-lucide-download"
      label="Скачать"
      color="neutral"
      variant="soft"
      size="xs"
      class="cursor-pointer shrink-0 ml-3"
      :ui="{ leadingIcon: 'size-3.5' }"
    />
  </div>
</template>
