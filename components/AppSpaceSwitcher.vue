<script setup lang="ts">
import { Button } from "@ui-sdk/vue/button";
import { Input, InputClear, InputGroup } from "@ui-sdk/vue/input";
import { useSpaces } from "~/composables/useSpaces";

const { spaces, current, clusters } = useSpaces();
const search = ref("");
const isOpen = ref(false);

const filteredClusters = computed(() => {
  const query = search.value.trim().toLowerCase();
  if (!query) return clusters.value;

  return clusters.value
    .map((cluster) => ({
      name: cluster.name,
      items: cluster.items.filter(
        (space) =>
          space.label.toLowerCase().includes(query) ||
          (space.description &&
            space.description.toLowerCase().includes(query)),
      ),
    }))
    .filter((cluster) => cluster.items.length > 0);
});

const totalMatches = computed(() =>
  filteredClusters.value.reduce((acc, c) => acc + c.items.length, 0),
);

function selectSpace() {
  isOpen.value = false;
}
</script>

<template>
  <div class="flex items-center">
    <!-- Switcher Trigger Button in Header -->
    <Button
      class="group inline-flex items-center gap-2 shrink-0 cursor-pointer rounded-lg border border-default bg-elevated/80 px-3 py-1.5 text-xs sm:text-sm font-medium text-highlighted hover:bg-elevated transition-colors focus-visible:outline-2 focus-visible:outline-primary"
      :aria-label="`Сменить раздел. Текущий: ${current?.label || 'не выбран'}`"
      @click="isOpen = true"
    >
      <span class="truncate max-w-40 sm:max-w-64">
        {{ current?.label || "Выбрать раздел" }}
      </span>
      <UIcon
        name="i-lucide-chevron-down"
        class="size-3.5 text-muted group-hover:text-highlighted shrink-0"
        aria-hidden="true"
      />
    </Button>

    <!-- Centered Modal Dialog -->
    <UModal
      v-model:open="isOpen"
      title="Выбор раздела"
      :ui="{
        content:
          'sm:max-w-2xl p-0 overflow-hidden shadow-none rounded-xl border border-default bg-white dark:bg-[#161616]',
      }"
    >
      <template #content>
        <div class="flex flex-col max-h-[80vh]">
          <!-- Search bar header -->
          <div
            class="p-3.5 sm:p-4 border-b border-default bg-muted/15 shrink-0"
          >
            <InputGroup
              class="flex items-center rounded-lg border border-default bg-default focus-within:ring-1 focus-within:ring-primary"
            >
              <Input
                v-model="search"
                type="search"
                aria-label="Поиск раздела"
                autofocus
                placeholder="Название или описание раздела"
                class="flex-1 min-w-0 bg-transparent px-3 py-2 text-xs sm:text-sm text-highlighted placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              <InputClear
                aria-label="Очистить поиск раздела"
                class="mr-2 rounded px-1.5 text-xs text-muted hover:text-highlighted cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span aria-hidden="true">✕</span>
              </InputClear>
            </InputGroup>
          </div>

          <!-- Clusters & Spaces list/grid -->
          <div
            class="overflow-y-auto p-5 sm:p-6 space-y-6 sm:space-y-7 flex-1 overscroll-contain"
          >
            <div
              v-if="filteredClusters.length === 0"
              class="py-8 text-center text-xs text-muted"
            >
              Ничего не найдено по запросу «{{ search }}»
            </div>

            <section
              v-for="cluster in filteredClusters"
              :key="cluster.name"
              class="space-y-3"
            >
              <div class="flex items-center gap-2.5 px-1">
                <span class="text-xs font-medium text-muted">
                  {{ cluster.name }}
                </span>
                <span class="h-px flex-1 bg-default" />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
                <NuxtLink
                  v-for="space in cluster.items"
                  :key="space.id"
                  :to="space.to"
                  class="group p-3.5 sm:p-4 rounded-lg border text-left transition-colors flex flex-col justify-between cursor-pointer"
                  :class="[
                    space.id === current?.id
                      ? 'border-primary/60 bg-elevated/70'
                      : 'border-default/60 hover:border-default hover:bg-elevated/40',
                  ]"
                  @click="selectSpace"
                >
                  <div class="flex items-start justify-between gap-2.5">
                    <span
                      class="text-xs sm:text-sm font-medium truncate text-highlighted"
                    >
                      {{ space.label }}
                    </span>
                    <span
                      v-if="space.id === current?.id"
                      class="text-xs font-normal text-muted shrink-0 bg-muted/60 px-2 py-0.5 rounded"
                    >
                      текущий
                    </span>
                  </div>

                  <p
                    v-if="space.description"
                    class="mt-2 text-xs text-muted line-clamp-2 leading-relaxed"
                  >
                    {{ space.description }}
                  </p>
                </NuxtLink>
              </div>
            </section>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
