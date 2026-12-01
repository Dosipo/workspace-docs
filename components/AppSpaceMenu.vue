<script setup lang="ts">
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuTrigger,
} from "@ui-sdk/vue/menu";

const { current, clusters } = useSpaces();
</script>

<template>
  <Menu>
    <MenuTrigger
      class="group flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left hover:bg-elevated/70 cursor-pointer focus-visible:outline-2 focus-visible:outline-primary data-open:bg-elevated/70"
      :aria-label="`Раздел: ${current?.label ?? 'все разделы'}. Сменить раздел`"
    >
      <span class="min-w-0">
        <span class="block truncate text-xs text-muted">{{ current?.cluster ?? "База знаний" }}</span>
        <span class="block truncate text-sm text-highlighted">{{ current?.label ?? "Все разделы" }}</span>
      </span>
      <UIcon
        name="i-lucide-chevrons-up-down"
        class="size-4 shrink-0 text-muted group-hover:text-highlighted"
        aria-hidden="true"
      />
    </MenuTrigger>

    <MenuContent
      side="bottom"
      align="start"
      :side-offset="4"
      class="z-50 max-h-(--available-height) w-72 overflow-y-auto rounded-lg border border-default bg-default p-1.5 shadow-sm focus:outline-none"
    >
      <MenuItem
        value="home"
        class="flex cursor-pointer items-center rounded px-2.5 py-1.5 text-sm text-default outline-none data-highlighted:bg-elevated data-highlighted:text-highlighted"
      >
        <template #render="{ props }">
          <NuxtLink v-bind="props" to="/">Главная: все разделы</NuxtLink>
        </template>
      </MenuItem>
      <MenuGroup v-for="cluster in clusters" :key="cluster.name" class="mt-1.5">
        <MenuGroupLabel class="px-2.5 py-1 text-[11px] text-muted">{{ cluster.name }}</MenuGroupLabel>
        <MenuItem
          v-for="space in cluster.items"
          :key="space.id"
          :value="space.id"
          class="flex cursor-pointer items-center justify-between gap-2 rounded px-2.5 py-1.5 text-sm outline-none data-highlighted:bg-elevated data-highlighted:text-highlighted"
          :class="space.status === 'soon' ? 'text-muted' : 'text-default'"
        >
          <template #render="{ props }">
            <NuxtLink
              v-bind="props"
              :to="space.to"
              :aria-current="space.id === current?.id ? 'page' : undefined"
            >
              <span class="truncate">{{ space.label }}</span>
              <span v-if="space.status === 'soon'" class="shrink-0 text-[11px] text-dimmed">скоро</span>
              <UIcon
                v-else-if="space.id === current?.id"
                name="i-lucide-check"
                class="size-3.5 shrink-0 text-muted"
                aria-hidden="true"
              />
            </NuxtLink>
          </template>
        </MenuItem>
      </MenuGroup>
    </MenuContent>
  </Menu>
</template>
