<script setup lang="ts">
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/vue/command";
import {
  searchPages,
  searchSections,
  searchSpaces,
  type CommandEntry,
  type SearchPage,
  type SearchSection,
  type SearchSpace,
} from "~/lib/command-search";

const props = defineProps<{
  pages: SearchPage[];
  sections: SearchSection[];
  spaces: SearchSpace[];
  actions: CommandEntry[];
  loading?: boolean;
}>();

const emit = defineEmits<{ action: [entry: CommandEntry, query: string] }>();

const query = ref("");

const groups = computed(() => {
  const q = query.value.trim();
  if (!q) {
    return [
      { label: "Действия", items: props.actions },
      { label: "Разделы", items: searchSpaces("", props.spaces) },
    ];
  }
  const pages = searchPages(q, props.pages);
  const found = new Set(pages.map((p) => p.to!));
  const actions = props.actions.filter((a) =>
    a.label.toLowerCase().includes(q.toLowerCase()) || a.value === "action:ask",
  );
  return [
    { label: "Страницы", items: pages },
    { label: "В тексте страниц", items: searchSections(q, props.sections, found) },
    { label: "Разделы", items: searchSpaces(q, props.spaces) },
    { label: "Действия", items: actions },
  ].filter((group) => group.items.length);
});

const byValue = computed(
  () => new Map(groups.value.flatMap((g) => g.items).map((item) => [item.value, item])),
);

// Keep the best result highlighted as the query changes, so Enter opens it.
const highlighted = ref<string | null>(null);
watch(
  groups,
  (next) => {
    highlighted.value = next[0]?.items[0]?.value ?? null;
  },
  { immediate: true, flush: "post" },
);

function onAction(value: string) {
  const entry = byValue.value.get(value);
  if (entry) emit("action", entry, query.value.trim());
}

const itemClass =
  "flex min-w-0 cursor-pointer items-baseline justify-between gap-3 rounded-md px-2.5 py-2 text-sm text-default data-highlighted:bg-elevated data-highlighted:text-highlighted data-disabled:opacity-50";
</script>

<template>
  <Command
    :query="query"
    :value="highlighted"
    :auto-highlight="false"
    @value-change="(next: string | null) => (highlighted = next)"
    :filter="false"
    class="flex min-h-0 flex-col"
    @query-change="(next: string) => (query = next)"
    @action="onAction"
  >
    <div class="flex items-center gap-2 border-b border-default px-3.5">
      <UIcon name="i-lucide-search" class="size-4 shrink-0 text-muted" aria-hidden="true" />
      <CommandInput
        aria-label="Поиск по базе знаний"
        placeholder="Страница, термин или раздел"
        class="h-12 min-w-0 flex-1 bg-transparent text-sm text-highlighted placeholder:text-muted focus:outline-none"
      />
    </div>
    <CommandEmpty v-slot="{ state }" class="text-center text-sm text-muted">
      <p v-if="state.empty" class="px-4 py-8">
        {{ loading ? "Загружаю страницы…" : `Ничего не найдено по запросу «${query}»` }}
      </p>
    </CommandEmpty>
    <CommandList class="max-h-[min(60vh,28rem)] overflow-y-auto overscroll-contain p-1.5">
      <CommandGroup v-for="group in groups" :key="group.label" class="py-1">
        <CommandGroupLabel class="px-2.5 pt-1.5 pb-1 text-xs text-muted">
          {{ group.label }}
        </CommandGroupLabel>
        <CommandItem
          v-for="item in group.items"
          :key="item.value"
          :value="item.value"
          :label="item.label"
          :class="itemClass"
        >
          <span class="min-w-0">
            <span class="block truncate">
              {{ item.value === "action:ask" && query.trim() ? `Спросить ассистента: «${query.trim()}»` : item.label }}
            </span>
            <span
              v-if="item.hint && !item.value.startsWith('space:')"
              class="block truncate text-xs text-muted"
            >{{ item.hint }}</span>
          </span>
          <span
            v-if="item.hint && item.value.startsWith('space:')"
            class="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted"
          >{{ item.hint }}</span>
        </CommandItem>
      </CommandGroup>
    </CommandList>
  </Command>
</template>
