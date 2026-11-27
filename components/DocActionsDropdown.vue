<script setup lang="ts">
import { useClipboard } from "@vueuse/core";
import { useSpaces } from "../composables/useSpaces";

const props = defineProps<{
  path: string;
  title?: string;
}>();

const { current } = useSpaces();
const { copy } = useClipboard();
const toast = useToast();

const isOpen = ref(false);
const copied = ref(false);
const loadingCopy = ref(false);

const historyModalRef = ref<any>(null);
const mcpModalRef = ref<any>(null);

let timer: ReturnType<typeof setTimeout> | null = null;

// Action 1: Copy Markdown with audit tracking
async function handleCopyMarkdown() {
  if (loadingCopy.value) return;
  loadingCopy.value = true;

  try {
    // Audit track
    await $fetch("/api/audit/track", {
      method: "POST",
      body: {
        path: props.path,
        title: props.title,
        action: "copy_markdown",
        metadata: { trigger: "dropdown_copy_markdown" },
      },
    }).catch(() => {});

    // Fetch raw markdown
    const rawUrl = `/raw${props.path.endsWith("/") ? props.path.slice(0, -1) : props.path}.md`;
    const markdown = await $fetch<string>(rawUrl);

    await copy(markdown);
    copied.value = true;
    isOpen.value = false;

    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      copied.value = false;
    }, 2000);

    toast.add({
      title: "Markdown скопирован",
      description: "Текст страницы сохранен в буфер обмена",
      icon: "i-lucide-check",
      color: "neutral",
    });
  } catch (err: any) {
    console.error("Failed to copy markdown:", err);
    toast.add({
      title: "Не удалось скопировать",
      description:
        err?.data?.statusMessage || "Доступ ограничен политикой безопасности",
      icon: "i-lucide-alert-triangle",
      color: "error",
    });
  } finally {
    loadingCopy.value = false;
  }
}

// Action 2: Open Git History with audit tracking
function handleOpenHistory() {
  isOpen.value = false;
  if (historyModalRef.value) {
    historyModalRef.value.open();
  }
}

// Action 3: Open MCP Config with audit tracking
function handleOpenMcp() {
  isOpen.value = false;
  if (mcpModalRef.value) {
    mcpModalRef.value.open();
  }
}
</script>

<template>
  <div class="relative inline-flex items-center">
    <!-- Action Dropdown Popover -->
    <UPopover
      v-model:open="isOpen"
      :content="{ side: 'bottom', align: 'end', sideOffset: 6 }"
    >
      <UButton
        color="neutral"
        variant="soft"
        size="sm"
        icon="i-lucide-more-horizontal"
        trailing-icon="i-lucide-chevron-down"
        class="cursor-pointer text-xs font-normal"
        :ui="{ trailingIcon: 'size-3 text-muted shrink-0' }"
      >
        Действия
      </UButton>

      <template #content>
        <div class="w-64 p-1.5 flex flex-col gap-0.5">
          <div
            class="px-2.5 py-1 text-[11px] font-medium text-muted uppercase tracking-wider"
          >
            Действия со страницей
          </div>

          <!-- Copy Markdown -->
          <button
            type="button"
            class="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs text-default hover:text-highlighted hover:bg-elevated/70 transition-colors cursor-pointer text-left"
            @click="handleCopyMarkdown"
          >
            <div class="flex items-center gap-2">
              <UIcon
                :name="copied ? 'i-lucide-check' : 'i-lucide-copy'"
                class="size-4 shrink-0 text-muted"
                :class="{ 'text-emerald-500': copied }"
              />
              <span>{{ copied ? "Скопировано!" : "Копировать Markdown" }}</span>
            </div>
            <span class="text-[10px] text-muted font-mono">.md</span>
          </button>

          <!-- Git History & Diff -->
          <button
            type="button"
            class="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs text-default hover:text-highlighted hover:bg-elevated/70 transition-colors cursor-pointer text-left"
            @click="handleOpenHistory"
          >
            <div class="flex items-center gap-2">
              <UIcon
                name="i-lucide-history"
                class="size-4 shrink-0 text-muted"
              />
              <span>История изменений</span>
            </div>
            <span class="text-[10px] text-muted font-mono">git diff</span>
          </button>

          <div class="my-1 h-px bg-default/60" />

          <!-- Connect MCP Server -->
          <button
            type="button"
            class="w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs text-default hover:text-highlighted hover:bg-elevated/70 transition-colors cursor-pointer text-left"
            @click="handleOpenMcp"
          >
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-bot" class="size-4 shrink-0 text-primary" />
              <div class="flex flex-col">
                <span class="font-medium">Подключить в агента</span>
                <span class="text-[10px] text-muted"
                  >MCP сервер страницы/раздела</span
                >
              </div>
            </div>
            <UIcon name="i-lucide-plug" class="size-3.5 text-muted shrink-0" />
          </button>
        </div>
      </template>
    </UPopover>

    <!-- Modals mounted invisibly and triggered via methods -->
    <DocHistoryModal ref="historyModalRef" :path="path" :title="title">
      <template #default="{ open }">
        <span class="hidden" />
      </template>
    </DocHistoryModal>

    <DocMcpModal
      ref="mcpModalRef"
      :path="path"
      :title="title"
      :space-id="current?.id"
      :space-label="current?.label"
    >
      <template #default="{ open }">
        <span class="hidden" />
      </template>
    </DocMcpModal>
  </div>
</template>
