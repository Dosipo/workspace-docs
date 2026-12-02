<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ResearchItem } from '~/types/research-item'
import { byPublishedDesc } from '~/lib/research'
import { typeLabel } from '~/lib/okf-view.js'

const props = defineProps<{
  items: ResearchItem[]
}>()

const selected = ref('')

const types = computed(() => [...new Set(props.items.map(i => i.type))])

const visible = computed(() => props.items
  .filter(i => !selected.value || i.type === selected.value)
  .slice()
  .sort(byPublishedDesc))
</script>

<template>
  <div class="my-6">
    <div v-if="types.length > 1" class="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs" role="group" aria-label="Тип материала">
      <button
        v-for="value in ['', ...types]"
        :key="value || 'all'"
        type="button"
        :aria-pressed="selected === value"
        class="rounded text-muted hover:text-highlighted aria-pressed:text-highlighted aria-pressed:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
        @click="selected = value"
      >
        {{ value ? typeLabel(value) : 'Все' }}
      </button>
    </div>

    <p v-if="!visible.length" class="text-sm text-muted">
      Материалов пока нет
    </p>

    <ul v-else class="divide-y divide-default/50 border-y border-default/50">
      <li v-for="item in visible" :key="item.path" class="flex items-baseline gap-3 py-2 text-sm">
        <span class="w-20 shrink-0 font-mono text-xs text-muted">{{ item.published }}</span>
        <NuxtLink :to="item.path" class="shrink-0 text-highlighted hover:underline underline-offset-2">
          {{ item.title }}
        </NuxtLink>
        <span v-if="item.status === 'draft'" class="shrink-0 text-xs text-muted">черновик</span>
        <span class="min-w-0 truncate text-xs text-muted">{{ item.publisher }}</span>
        <span class="ml-auto shrink-0 text-xs text-muted">{{ typeLabel(item.type) }}</span>
      </li>
    </ul>
  </div>
</template>
