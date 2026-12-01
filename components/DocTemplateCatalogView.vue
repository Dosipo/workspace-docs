<script setup lang="ts">
import { computed, ref } from 'vue'
import type { TemplateCard } from '~/types/template-card'
import { Button } from '@ui-sdk/vue/button'
import { Field, FieldLabel } from '@ui-sdk/vue/field'
import { Input, InputClear, InputGroup } from '@ui-sdk/vue/input'
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/vue/segmented-control'
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@ui-sdk/vue/select'

const props = defineProps<{
  templates: TemplateCard[]
}>()

const emit = defineEmits<{
  copy: [path: string]
}>()

const templates = computed(() => props.templates)

const searchQuery = ref('')
const selectedCategory = ref<string | null>('all')
const selectedStatus = ref<string | null>('all')

const statusItems = [
  { value: 'all', label: 'Все статусы' },
  { value: 'stable', label: 'Действующие' },
  { value: 'draft', label: 'Черновики' },
  { value: 'deprecated', label: 'Архивные' }
]

const categoryItemClass = 'px-2.5 py-1 text-xs rounded border border-transparent bg-default/30 text-muted hover:text-highlighted transition-colors focus-visible:outline-2 focus-visible:outline-primary data-checked:bg-primary/10 data-checked:text-highlighted data-checked:border-primary/30'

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
  return templates.value.filter((t) => {
    // Category filter
    if (selectedCategory.value && selectedCategory.value !== 'all' && t.category !== selectedCategory.value) {
      return false
    }
    // Status filter
    if (selectedStatus.value && selectedStatus.value !== 'all' && t.status !== selectedStatus.value) {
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
</script>


<template>
  <div class="space-y-6 my-6">
    <div class="space-y-3 p-4 rounded-lg border border-default/70 bg-muted/10">
      <div class="flex flex-col sm:flex-row gap-3">
        <Field class="flex-1 min-w-0">
          <FieldLabel class="sr-only">Поиск шаблона</FieldLabel>
          <InputGroup class="flex items-center rounded border border-default/70 bg-default/40 focus-within:border-highlighted transition-colors">
            <Input
              v-model="searchQuery"
              type="search"
              placeholder="Название, код или назначение"
              class="flex-1 min-w-0 bg-transparent px-3 py-1.5 text-xs text-highlighted placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            <InputClear
              aria-label="Очистить поиск шаблона"
              class="mr-1 px-1.5 text-xs text-muted hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary rounded"
            >
              <span aria-hidden="true">✕</span>
            </InputClear>
          </InputGroup>
        </Field>

        <Select v-model:value="selectedStatus" :items="statusItems">
          <div class="flex items-center gap-1.5 text-xs">
            <SelectLabel class="text-muted">Статус шаблона</SelectLabel>
            <SelectTrigger class="inline-flex items-center gap-2 px-2 py-1.5 text-xs rounded border border-default/70 bg-default/40 text-highlighted focus-visible:outline-2 focus-visible:outline-primary data-open:border-highlighted">
              <SelectValue />
              <span aria-hidden="true" class="text-muted">▾</span>
            </SelectTrigger>
          </div>
          <SelectContent
            side="bottom"
            align="end"
            :side-offset="4"
            class="z-50 min-w-44 rounded border border-default bg-default p-1 text-xs focus:outline-none"
          >
            <SelectItem
              v-for="item in statusItems"
              :key="item.value"
              :value="item.value"
              class="cursor-default rounded px-2 py-1.5 text-muted outline-none data-highlighted:bg-elevated data-highlighted:text-highlighted data-selected:text-highlighted"
            >
              {{ item.label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-default/30">
        <span id="template-category-label" class="text-xs text-muted mr-1">Категория шаблона</span>
        <SegmentedControl
          v-model:value="selectedCategory"
          aria-labelledby="template-category-label"
          class="flex flex-wrap gap-1.5"
        >
          <SegmentedControlItem
            value="all"
            :class="categoryItemClass"
          >
            Все ({{ templates.length }})
          </SegmentedControlItem>
          <SegmentedControlItem
            v-for="cat in categories"
            :key="cat"
            :value="cat"
            :class="categoryItemClass"
          >
            {{ cat }}
          </SegmentedControlItem>
        </SegmentedControl>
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
        class="flex flex-col justify-between p-4 rounded-lg border border-default/70 bg-default/30 hover:border-default/90 transition-colors text-xs space-y-3"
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
              <Button
                :aria-label="`Скопировать разметку: ${tpl.title}`"
                class="inline-flex items-center rounded px-1.5 py-1 text-muted hover:text-highlighted hover:bg-elevated focus-visible:outline-2 focus-visible:outline-primary data-pending:opacity-60"
                @click="emit('copy', tpl.path)"
              >
                <UIcon name="i-lucide-copy" class="size-3.5" aria-hidden="true" />
              </Button>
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
