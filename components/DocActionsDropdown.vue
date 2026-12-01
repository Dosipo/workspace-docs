<script setup lang="ts">
import { useClipboard } from "@vueuse/core";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/vue/menu";
import { useSpaces } from "../composables/useSpaces";

const props = defineProps<{
  path: string;
  title?: string;
}>();

const { current } = useSpaces();
const { copy } = useClipboard();
const toast = useToast();

const loadingCopy = ref(false);

const itemClass =
  "flex items-center justify-between gap-2 rounded px-2.5 py-2 text-xs text-default cursor-pointer outline-none data-highlighted:bg-elevated data-highlighted:text-highlighted data-pending:opacity-60";

const historyModalRef = ref<any>(null);
const mcpModalRef = ref<any>(null);
const triggerRef = ref<{ $el: HTMLElement } | null>(null);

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
  if (historyModalRef.value) {
    historyModalRef.value.open(triggerRef.value?.$el);
  }
}

// Action 3: Open MCP Config with audit tracking
function handleOpenMcp() {
  if (mcpModalRef.value) {
    mcpModalRef.value.open(triggerRef.value?.$el);
  }
}
</script>

<template>
  <div class="relative inline-flex items-center">
    <Menu>
      <MenuTrigger
        ref="triggerRef"
        class="inline-flex items-center gap-1.5 rounded-md bg-elevated/60 px-2.5 py-1.5 text-xs text-highlighted hover:bg-elevated cursor-pointer focus-visible:outline-2 focus-visible:outline-primary data-open:bg-elevated"
      >
        Действия
        <UIcon name="i-lucide-chevron-down" class="size-3 text-muted shrink-0" aria-hidden="true" />
      </MenuTrigger>

      <MenuContent
        side="bottom"
        align="start"
        :side-offset="6"
        class="z-50 w-64 rounded-md border border-default bg-default p-1.5 flex flex-col gap-0.5 focus:outline-none"
      >
        <MenuGroup>
          <MenuGroupLabel class="px-2.5 py-1 text-[11px] text-muted">
            Действия со страницей
          </MenuGroupLabel>

          <MenuItem
            value="copy-markdown"
            :class="itemClass"
            @select="handleCopyMarkdown"
          >
            <span class="flex items-center gap-2">
              <MenuItemIcon>
                <UIcon name="i-lucide-copy" class="size-4 text-muted" />
              </MenuItemIcon>
              Копировать Markdown
            </span>
            <span class="text-[10px] text-muted font-mono" aria-hidden="true">.md</span>
          </MenuItem>

          <MenuItem
            value="history"
            :class="itemClass"
            @select="handleOpenHistory"
          >
            <span class="flex items-center gap-2">
              <MenuItemIcon>
                <UIcon name="i-lucide-history" class="size-4 text-muted" />
              </MenuItemIcon>
              История изменений
            </span>
            <span class="text-[10px] text-muted font-mono" aria-hidden="true">git diff</span>
          </MenuItem>
        </MenuGroup>

        <MenuSeparator class="my-1 h-px bg-default/60" />

        <MenuItem
          value="connect-mcp"
          :class="itemClass"
          @select="handleOpenMcp"
        >
          <span class="flex items-center gap-2">
            <MenuItemIcon>
              <UIcon name="i-lucide-plug" class="size-4 text-muted" />
            </MenuItemIcon>
            Подключить в агента
          </span>
          <span class="text-[10px] text-muted" aria-hidden="true">MCP</span>
        </MenuItem>
      </MenuContent>
    </Menu>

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
