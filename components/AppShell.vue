<script setup lang="ts">
import { useSidebar } from "~/composables/useSidebar";

const { isOpen } = useSidebar();
</script>

<template>
  <div class="sm:flex min-h-[calc(100dvh-var(--ui-header-height))]">
    <!-- Desktop Collapsible Animated Sidebar -->
    <aside
      class="sticky top-(--ui-header-height) hidden h-[calc(100dvh-var(--ui-header-height))] shrink-0 border-e border-default sm:block select-none transition-all duration-200 ease-in-out overflow-hidden"
      :class="[
        isOpen
          ? 'w-60 md:w-64 lg:w-72 opacity-100'
          : 'w-0 opacity-0 border-transparent pointer-events-none',
      ]"
    >
      <div class="w-60 md:w-64 lg:w-72 h-full">
        <AppSidebar />
      </div>
    </aside>

    <UMain class="min-w-0 flex-1 transition-all duration-200 ease-in-out">
      <slot />
    </UMain>
    <ClientOnly>
      <AppToasts />
    </ClientOnly>
  </div>
</template>
