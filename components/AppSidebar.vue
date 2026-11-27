<script setup lang="ts">
import { useSpaces } from "~/composables/useSpaces";

const { groups, pages, current: currentSpace } = useSpaces();

// Filter out internal/hidden items
const cleanPages = computed(() =>
  pages.value.filter(
    (p) =>
      !p.path.startsWith("/.") &&
      p.navigation !== false &&
      p.title !== "Okf Authors",
  ),
);

const cleanGroups = computed(() =>
  groups.value.filter(
    (g) => !g.path.startsWith("/.") && g.navigation !== false,
  ),
);

// Standardized group header for standalone / single-folder sections
const standaloneHeader = computed(() => {
  if (cleanGroups.value.length === 0) {
    return currentSpace.value?.label || "Материалы";
  }
  return "Обзор";
});
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <!-- Active Space Header indicator in sidebar -->
    <div
      v-if="currentSpace"
      class="border-b border-default px-4 py-2.5 shrink-0 bg-muted/15"
    >
      <div
        v-if="currentSpace.cluster"
        class="text-xs text-muted leading-tight mb-0.5 truncate font-normal"
      >
        {{ currentSpace.cluster }}
      </div>
      <div class="text-sm font-medium text-highlighted truncate">
        {{ currentSpace.label }}
      </div>
    </div>

    <!-- Scrollable Navigation Tree -->
    <nav class="flex-1 overflow-y-auto px-2 py-3 space-y-2">
      <!-- Standalone root pages with standardized divider header -->
      <section v-if="cleanPages.length" class="pt-1.5">
        <div class="px-2.5 py-1.5 flex items-center gap-2.5">
          <span
            class="text-[10px] uppercase font-medium tracking-wider text-muted/60 select-none shrink-0"
          >
            {{ standaloneHeader }}
          </span>
          <span class="h-px flex-1 bg-default/50" />
        </div>
        <UContentNavigation
          :navigation="cleanPages"
          variant="pill"
          color="neutral"
          :highlight="false"
          :default-open="true"
          as="div"
        />
      </section>

      <!-- Grouped sections with refined visual dividers -->
      <section
        v-for="(group, index) in cleanGroups"
        :key="index"
        class="pt-1.5"
      >
        <div class="px-2.5 py-1.5 flex items-center gap-2.5">
          <span
            class="text-[10px] uppercase font-medium tracking-wider text-muted/60 select-none shrink-0"
          >
            {{ group.title }}
          </span>
          <span class="h-px flex-1 bg-default/50" />
        </div>
        <UContentNavigation
          :navigation="group.children"
          variant="pill"
          color="neutral"
          :highlight="false"
          :default-open="true"
          as="div"
        />
      </section>
    </nav>
  </div>
</template>
