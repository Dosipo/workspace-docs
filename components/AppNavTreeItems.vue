<script setup lang="ts">
import { TreeGroup, TreeItem, TreeItemIndicator, TreeItemLabel } from "@ui-sdk/vue/tree";
import type { NavNode } from "~/lib/nav-tree";

defineProps<{ items: NavNode[] }>();

const indent = { paddingInlineStart: "calc(var(--tree-level) * 0.75rem - 0.25rem)" };
const indicatorClass = "shrink-0 text-dimmed transition-transform data-expanded:rotate-90";
const labelClass =
  "group flex w-full min-w-0 items-center gap-1.5 rounded-md py-1.5 pe-2 text-sm text-muted cursor-pointer hover:bg-elevated/60 hover:text-highlighted data-current:bg-elevated data-current:text-highlighted";
</script>

<template>
  <TreeItem
    v-for="item in items"
    :key="item.value"
    :value="item.value"
    :label="item.label"
    class="outline-none [&:focus-visible>[data-slot=tree-label]]:outline-2 [&:focus-visible>[data-slot=tree-label]]:outline-primary"
  >
    <TreeItemLabel v-if="item.href" :class="labelClass" :style="indent">
      <template #render="{ props }">
        <NuxtLink v-bind="props" :to="item.href">
          <TreeItemIndicator v-if="item.children" :class="indicatorClass">
            <UIcon name="i-lucide-chevron-right" class="size-3.5" aria-hidden="true" />
          </TreeItemIndicator>
          <span v-else class="w-3.5 shrink-0" aria-hidden="true" />
          <span class="min-w-0 truncate">{{ item.label }}</span>
        </NuxtLink>
      </template>
    </TreeItemLabel>
    <TreeItemLabel v-else :class="labelClass" :style="indent">
      <TreeItemIndicator v-if="item.children" :class="indicatorClass">
        <UIcon name="i-lucide-chevron-right" class="size-3.5" aria-hidden="true" />
      </TreeItemIndicator>
      <span v-else class="w-3.5 shrink-0" aria-hidden="true" />
      <span class="min-w-0 truncate">{{ item.label }}</span>
    </TreeItemLabel>
    <TreeGroup v-if="item.children">
      <AppNavTreeItems :items="item.children" />
    </TreeGroup>
  </TreeItem>
</template>
