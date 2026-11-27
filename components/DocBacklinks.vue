<script setup lang="ts">
const props = defineProps<{
  path: string
}>()

const { data } = await useFetch('/api/knowledge/backlinks', {
  query: { path: computed(() => props.path) },
  key: computed(() => `backlinks-${props.path}`),
  default: () => ({ backlinks: [] })
})

const backlinks = computed(() => data.value?.backlinks || [])
</script>

<template>
  <div
    v-if="backlinks.length"
    class="my-8 rounded-lg border border-default p-4 bg-muted/10 space-y-3"
  >
    <div class="flex items-center gap-2 text-xs font-medium text-muted">
      <UIcon name="i-lucide-network" class="size-4 text-muted" />
      <span>Упоминается в материалах (обратные ссылки)</span>
      <span class="text-[11px] text-muted">({{ backlinks.length }})</span>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
      <NuxtLink
        v-for="item in backlinks"
        :key="item.path"
        :to="item.path"
        class="group p-2.5 rounded-lg border border-default/70 hover:border-default hover:bg-elevated/40 transition-all flex flex-col justify-between"
      >
        <span class="text-xs font-medium text-highlighted group-hover:text-primary transition-colors leading-snug">
          {{ item.title }}
        </span>
        <span v-if="item.description" class="text-[11px] text-muted line-clamp-1 mt-1">
          {{ item.description }}
        </span>
      </NuxtLink>
    </div>
  </div>
</template>
