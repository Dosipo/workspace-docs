<script setup lang="ts">
import { useClipboard } from '@vueuse/core'

const { copy } = useClipboard()
const toast = useToast()

const { data: allDocs, status: fetchStatus } = await useAsyncData('templates-catalog-data', async () => {
  try {
    const docs = await queryCollection('docs').all()
    return docs || []
  } catch (err) {
    console.error('Failed to load templates:', err)
    return []
  }
})

// Filter documents that are templates
const templates = computed(() => {
  const docs = allDocs.value || []
  return docs
    .filter((doc: any) => {
      const meta = doc.meta || {}
      return meta.type === 'Template' || doc.type === 'Template' || Boolean(meta.template) || Boolean(doc.template)
    })
    .map((doc: any) => {
      const meta = doc.meta || {}
      const t = meta.template || doc.template || {}
      return {
        path: doc.path,
        title: doc.title,
        description: t.purpose || meta.purpose || doc.description || '',
        code: t.code || meta.code || '',
        version: t.version || meta.version || '1.0',
        status: t.status || doc.status || meta.status || 'active',
        category: t.category || meta.category || 'Общие',
        effectiveFrom: t.effective_from || meta.effective_from || meta.created || '',
        reviewBefore: t.review_before || meta.review_before || doc.review_before || '',
        historyCount: Array.isArray(t.history) ? t.history.length : (Array.isArray(meta.history) ? meta.history.length : 1),
        downloadUrl: t.download_url || meta.download_url || '',
        formats: Array.isArray(t.formats) ? t.formats : (t.download_url ? ['docx', 'md'] : ['md'])
      }
    })
})

const searchQuery = ref('')
const selectedCategory = ref('all')
const selectedStatus = ref('all')

// Unique categories
const categories = computed(() => {
  const set = new Set<string>()
  for (const t of templates.value) {
    if (t.category) set.add(t.category)
  }
  return Array.from(set).sort()
})

const filteredTemplates = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return templates.value.filter((t: any) => {
    // Category filter
    if (selectedCategory.value !== 'all' && t.category !== selectedCategory.value) {
      return false
    }
    // Status filter
    if (selectedStatus.value !== 'all' && t.status !== selectedStatus.value) {
      return false
    }
    // Text search
    if (q) {
      const match =
        t.title?.toLowerCase().includes(q) ||
        t.code?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.category?.toLowerCase().includes(q)
      if (!match) return false
    }
    return true
  })
})

function getStatusBadge(status: string) {
  if (status === 'deprecated') {
    return { label: 'Архивная редакция', class: 'bg-error/10 text-error-highlighted border-error/30' }
  }
  if (status === 'draft') {
    return { label: 'Черновик', class: 'bg-warning/10 text-warning-highlighted border-warning/30' }
  }
  return { label: 'Действующий', class: 'bg-success/10 text-success-highlighted border-success/30' }
}

async function copyPath(path: string) {
  const rawUrl = `/raw${path.endsWith('/') ? path.slice(0, -1) : path}.md`
  try {
    const text = await $fetch<string>(rawUrl)
    await copy(text)
    toast.add({
      title: 'Шаблон скопирован',
      description: 'Текст шаблона скопирован в буфер обмена',
      icon: 'i-lucide-check',
      color: 'neutral'
    })
  } catch (err) {
    toast.add({
      title: 'Ошибка',
      description: 'Не удалось загрузить шаблон',
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  }
}
</script>

<template>
  <div class="space-y-6 my-6">
    <!-- Controls bar: Search and Filter options -->
    <div class="space-y-3 p-4 rounded-lg border border-default/70 bg-muted/10">
      <div class="flex flex-col sm:flex-row gap-3">
        <!-- Search input -->
        <div class="relative flex-1">
          <UIcon name="i-lucide-search" class="absolute left-3 top-2.5 size-4 text-muted pointer-events-none" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Поиск по названию шаблона, коду или назначению..."
            class="w-full pl-9 pr-3 py-1.5 text-xs rounded border border-default/70 bg-default/40 placeholder:text-muted focus:outline-none focus:border-highlighted transition-colors"
          />
        </div>

        <!-- Status selector -->
        <div class="flex items-center gap-1.5 text-xs">
          <span class="text-muted text-xs">Статус:</span>
          <select
            v-model="selectedStatus"
            class="px-2 py-1.5 text-xs rounded border border-default/70 bg-default/40 text-highlighted focus:outline-none"
          >
            <option value="all">Все статусы</option>
            <option value="active">Только действующие</option>
            <option value="draft">Черновики</option>
            <option value="deprecated">Архивные</option>
          </select>
        </div>
      </div>

      <!-- Category pills -->
      <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-default/30">
        <span class="text-xs text-muted mr-1">Раздел:</span>
        <button
          type="button"
          class="px-2.5 py-1 text-xs rounded transition-colors"
          :class="selectedCategory === 'all' ? 'bg-primary/15 text-highlighted font-medium border border-primary/30' : 'bg-default/30 text-muted hover:text-highlighted border border-transparent'"
          @click="selectedCategory = 'all'"
        >
          Все ({{ templates.length }})
        </button>
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          class="px-2.5 py-1 text-xs rounded transition-colors"
          :class="selectedCategory === cat ? 'bg-primary/15 text-highlighted font-medium border border-primary/30' : 'bg-default/30 text-muted hover:text-highlighted border border-transparent'"
          @click="selectedCategory = cat"
        >
          {{ cat }}
        </button>
      </div>
    </div>

    <!-- Empty state -->
    <div
      v-if="filteredTemplates.length === 0"
      class="py-12 px-4 text-center rounded-lg border border-default/60 bg-muted/5 text-muted space-y-2"
    >
      <UIcon name="i-lucide-file-question" class="size-8 mx-auto text-muted/60" />
      <p class="text-sm font-medium">Шаблоны не найдены</p>
      <p class="text-xs text-muted/80">Попробуйте изменить параметры поиска или фильтр разделов</p>
    </div>

    <!-- Templates Grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div
        v-for="tpl in filteredTemplates"
        :key="tpl.path"
        class="flex flex-col justify-between p-4 rounded-lg border border-default/70 bg-default/30 hover:border-default/90 transition-all text-xs space-y-3"
      >
        <!-- Card top: Status and Version -->
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span
              class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border"
              :class="getStatusBadge(tpl.status).class"
            >
              {{ getStatusBadge(tpl.status).label }}
            </span>

            <div class="flex items-center gap-1.5">
              <span v-if="tpl.code" class="font-mono text-[11px] text-muted bg-default/50 px-1.5 py-0.5 rounded">
                {{ tpl.code }}
              </span>
              <span class="font-medium text-highlighted bg-default/60 px-2 py-0.5 rounded border border-default/40 text-[11px]">
                v{{ tpl.version }}
              </span>
            </div>
          </div>

          <!-- Title -->
          <NuxtLink
            :to="tpl.path"
            class="block text-sm font-medium text-highlighted hover:underline underline-offset-2 leading-snug pt-0.5"
          >
            {{ tpl.title }}
          </NuxtLink>

          <!-- Description / Purpose -->
          <p v-if="tpl.description" class="text-muted leading-relaxed line-clamp-2">
            {{ tpl.description }}
          </p>
        </div>

        <!-- Card bottom: Metadata & actions -->
        <div class="pt-2.5 border-t border-default/40 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
            <span>{{ tpl.category }}</span>
            <span v-if="tpl.historyCount > 1">
              Редакций: {{ tpl.historyCount }}
            </span>
            <span v-else-if="tpl.effectiveFrom">
              Действует с: {{ tpl.effectiveFrom }}
            </span>
          </div>

          <div class="flex items-center justify-between gap-2 pt-0.5">
            <!-- Formats available -->
            <div class="flex items-center gap-1">
              <span
                v-for="fmt in tpl.formats"
                :key="fmt"
                class="px-1.5 py-0.2 rounded bg-default/40 text-[10px] text-muted uppercase font-mono"
              >
                {{ fmt }}
              </span>
            </div>

            <!-- Action buttons -->
            <div class="flex items-center gap-1.5">
              <UButton
                size="xs"
                variant="ghost"
                color="neutral"
                icon="i-lucide-copy"
                title="Скопировать разметку шаблона"
                @click="copyPath(tpl.path)"
              />
              <UButton
                size="xs"
                variant="soft"
                color="neutral"
                label="Открыть"
                :to="tpl.path"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
