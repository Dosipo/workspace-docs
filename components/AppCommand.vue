<script setup lang="ts">
import { useClipboard } from "@vueuse/core";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/vue/dialog";
import { toast } from "@ui-sdk/vue/toast";
import type { CommandEntry, SearchPage, SearchSection } from "~/lib/command-search";

const { isOpen } = useCommandPalette();
const { spaces } = useSpaces();
const { canAccessPath } = useUser();
const { isEnabled: isAssistantEnabled, open: openAssistant } = useAssistant();
const colorMode = useColorMode();
const appConfig = useAppConfig();
const { copy } = useClipboard();

const loaded = ref(false);
const pages = ref<SearchPage[]>([]);
const sections = ref<SearchSection[]>([]);

async function load() {
  if (loaded.value) return;
  const [allPages, allSections] = await Promise.all([
    queryCollection("docs").select("path", "title", "description", "navigation").all(),
    queryCollectionSearchSections("docs"),
  ]);
  pages.value = allPages.filter(
    (p) => p.navigation !== false && !p.path.startsWith("/.") && canAccessPath(p.path),
  );
  sections.value = (allSections as SearchSection[]).filter((s) =>
    canAccessPath(s.id.split("#")[0]!),
  );
  loaded.value = true;
}

watch(isOpen, (open) => {
  if (open) load();
});

const actions = computed<CommandEntry[]>(() => [
  ...(isAssistantEnabled.value
    ? [{ value: "action:ask", label: "Спросить ассистента", hint: "Ответ по страницам базы со ссылками" }]
    : []),
  { value: "action:mcp", label: "Скопировать адрес MCP-сервера", hint: "Для подключения базы к агенту" },
  { value: "action:agents", label: "Как подключить агента", to: "/#dlya-agentov" },
  { value: "action:theme", label: "Сменить тему оформления" },
  {
    value: "action:issue",
    label: "Сообщить о проблеме в базе",
    to: `${(appConfig.repo as { url: string }).url}/-/issues/new`,
  },
]);

async function run(entry: CommandEntry, query: string) {
  isOpen.value = false;
  switch (entry.value) {
    case "action:ask":
      openAssistant(query || undefined, Boolean(query));
      return;
    case "action:mcp":
      await copy(`${window.location.origin}/api/mcp`);
      toast.success("Адрес MCP скопирован", { description: `${window.location.origin}/api/mcp` });
      return;
    case "action:theme":
      colorMode.preference = colorMode.value === "dark" ? "light" : "dark";
      return;
  }
  if (!entry.to) return;
  if (entry.to.startsWith("http")) {
    window.open(entry.to, "_blank", "noopener");
    return;
  }
  await navigateTo(entry.to);
}
</script>

<template>
  <Dialog v-model:open="isOpen">
    <DialogTrigger
      shortcut="mod+k"
      class="inline-flex h-8 items-center gap-2 rounded-md border border-default px-2.5 text-xs text-muted hover:bg-elevated hover:text-highlighted cursor-pointer focus-visible:outline-2 focus-visible:outline-primary md:w-56"
      aria-label="Поиск и команды"
    >
      <UIcon name="i-lucide-search" class="size-3.5 shrink-0" aria-hidden="true" />
      <span class="hidden flex-1 text-left md:inline">Поиск и команды</span>
      <DialogShortcut class="hidden rounded border border-default px-1 text-[11px] md:inline" />
    </DialogTrigger>
    <DialogBackdrop class="fixed inset-0 z-[60] bg-black/30 dark:bg-black/50" />
    <DialogContent
      class="fixed top-[12vh] left-1/2 z-[61] w-[min(40rem,calc(100vw-1.5rem))] -translate-x-1/2 overflow-hidden rounded-xl border border-default bg-default p-0 shadow-lg"
    >
      <DialogTitle class="sr-only">Поиск и команды</DialogTitle>
      <AppCommandView
        :pages="pages"
        :sections="sections"
        :spaces="spaces"
        :actions="actions"
        :loading="!loaded"
        @action="run"
      />
    </DialogContent>
  </Dialog>
</template>
