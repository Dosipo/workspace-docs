<script setup lang="ts">
const { current, clusters, tree } = useSpaces();
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="shrink-0 border-b border-default p-2">
      <AppSpaceMenu />
    </div>

    <nav
      v-if="tree.length"
      class="flex-1 overflow-y-auto px-2 py-3"
      :aria-label="`Страницы раздела «${current?.label}»`"
    >
      <AppNavTree :items="tree" :label="`Страницы раздела «${current?.label}»`" />
    </nav>

    <nav v-else class="flex-1 overflow-y-auto px-2 py-3" aria-label="Разделы базы знаний">
      <section v-for="cluster in clusters" :key="cluster.name" class="mb-4">
        <h2 class="px-2.5 pb-1 text-xs text-muted">{{ cluster.name }}</h2>
        <ul class="flex flex-col gap-px">
          <li v-for="space in cluster.items" :key="space.id">
            <NuxtLink
              :to="space.to"
              class="flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm hover:bg-elevated/60 hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary"
              :class="space.status === 'soon' ? 'text-dimmed' : 'text-muted'"
              :aria-current="space.id === current?.id ? 'page' : undefined"
            >
              <span class="truncate">{{ space.label }}</span>
              <span v-if="space.status === 'soon'" class="shrink-0 text-[11px]">скоро</span>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </nav>
  </div>
</template>
