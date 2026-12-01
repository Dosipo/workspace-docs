<script setup lang="ts">
import { toast } from '@ui-sdk/vue/toast'
import { useClipboard } from '@vueuse/core'
import { Button } from '@ui-sdk/vue/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible'

const props = defineProps<{
  page: Record<string, any>
}>()

const { copy } = useClipboard()

// Extract template metadata from frontmatter or page.meta
const meta = computed(() => props.page?.meta || {})
const isTemplate = computed(() => {
  const type = meta.value?.type || props.page?.type
  return type === 'Template' || Boolean(meta.value?.template) || Boolean(props.page?.template)
})

const templateData = computed(() => {
  const t = meta.value?.template || props.page?.template || {}
  return {
    id: t.id || meta.value?.id || '',
    code: t.code || meta.value?.code || '',
    version: t.version || meta.value?.version || '1.0',
    effectiveFrom: t.effective_from || meta.value?.effective_from || meta.value?.created || '',
    reviewBefore: t.review_before || meta.value?.review_before || props.page?.review_before || '',
    status: t.status || props.page?.status || meta.value?.status || 'stable',
    supersededBy: t.superseded_by || props.page?.superseded_by || meta.value?.superseded_by || '',
    downloadUrl: t.download_url || meta.value?.download_url || '',
    downloadName: t.download_name || meta.value?.download_name || 'Бланк документа',
    history: Array.isArray(t.history) ? t.history : (Array.isArray(meta.value?.history) ? meta.value.history : [])
  }
})

const showHistory = ref(false)
const actionClass = 'rounded text-xs text-muted hover:text-highlighted underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primary data-pending:opacity-60'
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | null = null

const STATUS_LABEL: Record<string, string> = { draft: 'Черновик', deprecated: 'Устарел' }
const statusLabel = computed(() =>
  templateData.value.supersededBy ? STATUS_LABEL.deprecated : STATUS_LABEL[templateData.value.status] ?? '')

function ruDate(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : value
}

const facts = computed(() => {
  const t = templateData.value
  return [
    t.code,
    `v${t.version}`,
    t.effectiveFrom && `действует с ${ruDate(t.effectiveFrom)}`,
    t.reviewBefore && `пересмотр до ${ruDate(t.reviewBefore)}`,
  ].filter(Boolean)
})

async function copyTemplateMarkdown() {
  try {
    const rawUrl = `/raw${props.page.path.endsWith('/') ? props.page.path.slice(0, -1) : props.page.path}.md`
    const markdown = await $fetch<string>(rawUrl)
    await copy(markdown)
    copied.value = true
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 2000)

    toast.success('Шаблон скопирован', { description: 'Разметка шаблона скопирована в буфер обмена' })
  } catch (err: any) {
    toast.error('Ошибка копирования', { description: 'Не удалось получить текст шаблона' })
  }
}
</script>

<template>
  <Collapsible
    v-if="isTemplate"
    v-model:open="showHistory"
    class="mb-8 border-y border-default/50 py-2 text-xs text-muted"
  >
    <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <span v-if="statusLabel" class="text-highlighted">{{ statusLabel }}</span>
      <span v-for="fact in facts" :key="fact" class="whitespace-nowrap">{{ fact }}</span>
      <span class="ml-auto flex flex-wrap items-baseline gap-x-3">
        <Button :class="actionClass" @click="copyTemplateMarkdown">
          {{ copied ? 'Скопировано' : 'Скопировать разметку' }}
        </Button>
        <a
          v-if="templateData.downloadUrl"
          :href="templateData.downloadUrl"
          target="_blank"
          rel="noopener"
          :class="actionClass"
        >
          {{ templateData.downloadName }}
        </a>
        <CollapsibleTrigger v-if="templateData.history.length > 1" :class="actionClass">
          История ({{ templateData.history.length }})
        </CollapsibleTrigger>
      </span>
    </div>

    <p v-if="templateData.supersededBy" class="mt-1">
      Действующая редакция:
      <NuxtLink :to="templateData.supersededBy" class="text-highlighted underline underline-offset-2">
        {{ templateData.supersededBy }}
      </NuxtLink>
    </p>

    <CollapsiblePanel v-if="templateData.history.length > 1">
      <ol class="mt-2 space-y-1">
        <li v-for="item in templateData.history" :key="item.version">
          <span class="font-mono">v{{ item.version }}</span>
          <span v-if="item.date">, {{ item.date }}</span>
          <span v-if="item.summary || item.comment"> — {{ item.summary || item.comment }}</span>
        </li>
      </ol>
    </CollapsiblePanel>
  </Collapsible>
</template>
