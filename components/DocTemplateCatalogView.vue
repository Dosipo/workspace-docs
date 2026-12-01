<script setup lang="ts">
import { computed, ref } from 'vue'
import type { TemplateCard } from '~/types/template-card'
import { Field, FieldLabel } from '@ui-sdk/vue/field'
import { Input, InputClear, InputGroup } from '@ui-sdk/vue/input'

const props = defineProps<{
  templates: TemplateCard[]
}>()

// Search appears only when the list no longer fits on one screen.
const SEARCH_FROM = 9

const query = ref('')

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return props.templates
  return props.templates.filter(t =>
    [t.title, t.code, t.description, t.category].some(v => v?.toLowerCase().includes(q)))
})

const groups = computed(() => {
  const byCategory = new Map<string, TemplateCard[]>()
  for (const t of filtered.value) {
    const key = t.category || 'Общие'
    byCategory.set(key, [...(byCategory.get(key) ?? []), t])
  }
  return [...byCategory.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'ru'))
    .map(([category, items]) => ({
      category,
      items: items.sort((a, b) => (a.code || a.title).localeCompare(b.code || b.title, 'ru')),
    }))
})

const STATUS_LABEL: Record<string, string> = { draft: 'черновик', deprecated: 'устарел' }
</script>

<template>
  <div class="my-6 space-y-5">
    <Field v-if="templates.length >= SEARCH_FROM">
      <FieldLabel class="sr-only">Поиск шаблона</FieldLabel>
      <InputGroup class="flex items-center rounded border border-default/70 focus-within:border-highlighted transition-colors">
        <Input
          v-model="query"
          type="search"
          placeholder="Название, код или назначение"
          class="flex-1 min-w-0 bg-transparent px-3 py-1.5 text-sm text-highlighted placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        <InputClear
          aria-label="Очистить поиск шаблона"
          class="mr-1 px-1.5 text-xs text-muted hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary rounded"
        >
          <span aria-hidden="true">✕</span>
        </InputClear>
      </InputGroup>
    </Field>

    <p v-if="!filtered.length" class="text-sm text-muted">
      Шаблоны не найдены
    </p>

    <section v-for="group in groups" :key="group.category" :aria-label="group.category">
      <p class="mb-1 text-xs text-muted">
        {{ group.category }}
      </p>
      <ul class="divide-y divide-default/50 border-y border-default/50">
        <li
          v-for="tpl in group.items"
          :key="tpl.path"
          class="flex items-baseline gap-3 py-2 text-sm"
        >
          <NuxtLink :to="tpl.path" class="text-highlighted hover:underline underline-offset-2">
            {{ tpl.title }}
          </NuxtLink>
          <span v-if="STATUS_LABEL[tpl.status]" class="text-xs text-muted">
            {{ STATUS_LABEL[tpl.status] }}
          </span>
          <span class="ml-auto shrink-0 font-mono text-xs text-muted">
            <template v-if="tpl.code">{{ tpl.code }} · </template>v{{ tpl.version }}
          </span>
        </li>
      </ul>
    </section>
  </div>
</template>
