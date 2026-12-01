<script setup lang="ts">
import type { ContentNavigationItem } from "@nuxt/content";
import { Tree } from "@ui-sdk/vue/tree";
import { currentNode, toNavNodes, type NavSource } from "~/lib/nav-tree";

const props = defineProps<{ items: ContentNavigationItem[]; label: string }>();

const route = useRoute();
const nodes = computed(() => toNavNodes(props.items as unknown as NavSource[]));
const current = computed(() => currentNode(route.path, nodes.value));
</script>

<template>
  <Tree
    v-if="nodes.length"
    :aria-label="label"
    :items="nodes"
    mode="none"
    :current="current"
    class="flex flex-col gap-px"
  >
    <AppNavTreeItems :items="nodes" />
  </Tree>
</template>
