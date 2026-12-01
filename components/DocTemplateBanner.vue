<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import { Button } from '@ui-sdk/vue/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible'

const props = defineProps<{
  page: Record<string, any>
}>()

const { copy } = useClipboard()
const toast = useToast()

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
    status: t.status || props.page?.status || meta.value?.status || 'active',
    supersededBy: t.superseded_by || props.page?.superseded_by || meta.value?.superseded_by || '',
    category: t.category || meta.value?.category || '',
    purpose: t.purpose || meta.value?.purpose || props.page?.description || '',
    downloadUrl: t.download_url || meta.value?.download_url || '',
    downloadName: t.download_name || meta.value?.download_name || 'Бланк документа',
    history: Array.isArray(t.history) ? t.history : (Array.isArray(meta.value?.history) ? meta.value.history : [])
  }
})

const showHistory = ref(false)
const actionClass = 'inline-flex items-center gap-1.5 rounded border border-default/60 bg-default/40 px-2 py-1 text-xs text-highlighted hover:bg-elevated focus-visible:outline-2 focus-visible:outline-primary data-pending:opacity-60'
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | null = null

// Status styling (muted tints, no bold, status on top)
const statusConfig = computed(() => {
  const s = templateData.value.status
  if (s === 'deprecated' || Boolean(templateData.value.supersededBy)) {
    return {
      label: 'Архивная редакция (устарел)',
      badgeClass: 'bg-error/10 text-error-highlighted border-error/30'
    }
  }
  if (s === 'draft') {
    return {
      label: 'Черновик шаблона',
      badgeClass: 'bg-warning/10 text-warning-highlighted border-warning/30'
    }
  }
  return {
    label: 'Действующий шаблон',
    badgeClass: 'bg-success/10 text-success-highlighted border-success/30'
  }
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

    toast.add({
      title: 'Шаблон скопирован',
      description: 'Разметка шаблона скопирована в буфер обмена',
      icon: 'i-lucide-check',
      color: 'neutral'
    })
  } catch (err: any) {
    toast.add({
      title: 'Ошибка копирования',
      description: 'Не удалось получить текст шаблона',
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  }
}
</script>

<template>
  <div
    v-if="isTemplate"
    class="mb-8 rounded-lg border border-default/70 bg-muted/10 p-5 text-sm"
  >
    <!-- Top row: Status, Type and Version -->
    <div class="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-default/40">
      <div class="flex flex-wrap items-center gap-2">
        <!-- Status badge on top -->
        <span
          class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border"
          :class="statusConfig.badgeClass"
        >
          {{ statusConfig.label }}
        </span>

        <!-- Template badge -->
        <span class="inline-flex items-center px-2 py-0.5 rounded text-xs bg-muted/20 text-muted border border-default/50">
          Шаблон документа
        </span>

        <!-- Code if present -->
        <span
          v-if="templateData.code"
          class="text-xs text-muted font-mono bg-default/40 px-1.5 py-0.5 rounded"
        >
          {{ templateData.code }}
        </span>
      </div>

      <!-- Version & Category -->
      <div class="flex items-center gap-2 text-xs text-muted">
        <span v-if="templateData.category" class="hidden sm:inline">
          {{ templateData.category }}
        </span>
        <span class="font-medium text-highlighted bg-default/40 px-2 py-0.5 rounded border border-default/40">
          v{{ templateData.version }}
        </span>
      </div>
    </div>

    <!-- Warning if superseded -->
    <div
      v-if="templateData.supersededBy"
      class="mt-3 p-3 rounded border border-error/30 bg-error/5 text-xs text-error-highlighted flex items-start gap-2"
    >
      <UIcon name="i-lucide-alert-octagon" class="size-4 shrink-0 mt-0.5" />
      <div>
        <span>Документ перенесен в архив. Действующая редакция: </span>
        <NuxtLink :to="templateData.supersededBy" class="underline underline-offset-2 font-medium">
          {{ templateData.supersededBy }}
        </NuxtLink>
      </div>
    </div>

    <!-- Middle: Purpose and Dates -->
    <div class="mt-3.5 space-y-2">
      <p v-if="templateData.purpose" class="text-xs sm:text-sm text-muted leading-relaxed">
        {{ templateData.purpose }}
      </p>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted pt-1">
        <span v-if="templateData.effectiveFrom">
          Действует с: {{ templateData.effectiveFrom }}
        </span>
        <span v-if="templateData.reviewBefore">
          Срок пересмотра: до {{ templateData.reviewBefore }}
        </span>
        <span v-if="templateData.history.length">
          Редакций в истории: {{ templateData.history.length }}
        </span>
      </div>
    </div>

    <Collapsible v-model:open="showHistory" class="mt-4 pt-3 border-t border-default/40">
      <div class="flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex flex-wrap items-center gap-2">
          <Button
            :class="actionClass"
            @click="copyTemplateMarkdown"
          >
            <UIcon name="i-lucide-copy" class="size-3.5" aria-hidden="true" />
            {{ copied ? 'Скопировано' : 'Скопировать разметку' }}
          </Button>

          <a
            v-if="templateData.downloadUrl"
            :href="templateData.downloadUrl"
            target="_blank"
            rel="noopener"
            :class="actionClass"
          >
            <UIcon name="i-lucide-download" class="size-3.5" aria-hidden="true" />
            {{ templateData.downloadName }}
          </a>
        </div>

        <CollapsibleTrigger
          v-if="templateData.history.length"
          :class="actionClass"
        >
          История версий ({{ templateData.history.length }})
          <span aria-hidden="true" class="text-muted">{{ showHistory ? '▴' : '▾' }}</span>
        </CollapsibleTrigger>
      </div>

      <CollapsiblePanel
        v-if="templateData.history.length"
        class="mt-3.5 pt-3 border-t border-default/30 space-y-2.5"
      >
        <div class="text-xs text-muted">
          Хронология редакций
        </div>

        <ol class="space-y-2">
          <li
            v-for="item in templateData.history"
            :key="item.version"
            class="p-2.5 rounded border border-default/40 bg-default/20 text-xs space-y-1"
          >
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-medium text-highlighted">
                v{{ item.version }}
              </span>
              <span v-if="item.version === templateData.version" class="text-[10px] px-1.5 rounded bg-success/10 text-success-highlighted border border-success/30">
                текущая
              </span>
              <span v-if="item.date" class="text-muted">
                {{ item.date }}
              </span>
              <span v-if="item.author" class="text-muted">
                ({{ item.author }})
              </span>
            </div>
            <p v-if="item.summary || item.comment" class="my-0 text-muted leading-relaxed">
              {{ item.summary || item.comment }}
            </p>
          </li>
        </ol>
      </CollapsiblePanel>
    </Collapsible>
  </div>
</template>
