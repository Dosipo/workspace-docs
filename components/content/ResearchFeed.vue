<script setup lang="ts">
import type { ResearchItem } from '~/types/research-item'
import { RESEARCH_TYPES } from '~/lib/research'

const props = defineProps<{
  /** Show only materials under this path, e.g. /rynok/regulyatorika. Defaults to the whole section. */
  path?: string
}>()

const root = computed(() => (props.path || '/rynok').replace(/\/$/, ''))

const { data } = await useAsyncData(`research-feed:${root.value}`, async () => {
  try {
    return await queryCollection('docs').where('path', 'LIKE', `${root.value}/%`).all()
  } catch {
    return []
  }
})

const items = computed(() => (data.value || [])
  .map((doc: any): ResearchItem => {
    const meta = doc.meta || {}
    return {
      path: doc.path,
      title: doc.title,
      description: doc.description || '',
      type: meta.type || doc.type || '',
      status: meta.status || doc.status || 'stable',
      published: String(meta.published || meta.created || ''),
      publisher: meta.publisher || '',
    }
  })
  .filter(item => (RESEARCH_TYPES as readonly string[]).includes(item.type)))
</script>

<template>
  <ResearchFeedView :items="items" />
</template>
