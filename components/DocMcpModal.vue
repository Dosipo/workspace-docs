<script setup lang="ts">
import { Button } from "@ui-sdk/vue/button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@ui-sdk/vue/segmented-control";

type Scope = "page" | "space" | "all";
type Client = "opencode" | "claude" | "cursor" | "multica";

const props = defineProps<{
  path?: string;
  title?: string;
  spaceId?: string;
  spaceLabel?: string;
}>();

const isOpen = ref(false);
const scope = ref<Scope | null>("page");
const selectedClient = ref<Client | null>("opencode");

const clients: Array<{ value: Client; label: string }> = [
  { value: "opencode", label: "OpenCode" },
  { value: "claude", label: "Claude Desktop" },
  { value: "cursor", label: "Cursor / VS Code" },
  { value: "multica", label: "Multica" },
];

const scopeItems = computed(() => {
  const items: Array<{ value: Scope; label: string }> = [
    { value: "page", label: "Эта страница" },
  ];
  if (props.spaceId) items.push({ value: "space", label: "Раздел" });
  items.push({ value: "all", label: "Вся база" });
  return items;
});

const scopeHint = computed(() => {
  if (scope.value === "page")
    return `Агент увидит страницу «${props.title || props.path || "Текущая статья"}»`;
  if (scope.value === "space")
    return `Агент увидит раздел «${props.spaceLabel || props.spaceId}»`;
  return "Агент увидит все разделы базы";
});

const scopeItemClass =
  "min-w-0 px-2.5 py-2 rounded-lg border border-default bg-muted/30 text-left text-xs text-muted cursor-pointer hover:border-default/80 hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary data-checked:border-primary/60 data-checked:bg-primary/10 data-checked:text-highlighted";
const copied = ref(false);

const origin = ref("");
onMounted(() => {
  origin.value = window.location.origin;
});

const mcpUrl = computed(() => {
  const base = `${origin.value || "http://localhost:3200"}/api/mcp`;
  if (scope.value === "page" && props.path) {
    return `${base}?path=${encodeURIComponent(props.path)}`;
  }
  if (scope.value === "space" && props.spaceId) {
    return `${base}?space=${encodeURIComponent(props.spaceId)}`;
  }
  return base;
});

const serverName = computed(() => {
  if (scope.value === "page" && props.path) {
    return `workspace-page-${props.path.replace(/[^a-zA-Z0-9_-]/g, "_").slice(-24)}`;
  }
  if (scope.value === "space" && props.spaceId) {
    return `workspace-${props.spaceId}`;
  }
  return "workspace-docs";
});

const clientConfigSnippet = computed(() => {
  const url = mcpUrl.value;
  const name = serverName.value;

  if (selectedClient.value === "opencode") {
    return JSON.stringify(
      {
        mcp: {
          [name]: {
            type: "remote",
            url: url,
          },
        },
      },
      null,
      2,
    );
  }

  if (selectedClient.value === "claude") {
    return JSON.stringify(
      {
        mcpServers: {
          [name]: {
            url: url,
          },
        },
      },
      null,
      2,
    );
  }

  if (selectedClient.value === "cursor") {
    return JSON.stringify(
      {
        mcpServers: {
          [name]: {
            url: url,
            headers: {
              "Content-Type": "application/json",
            },
          },
        },
      },
      null,
      2,
    );
  }

  // Multica
  return JSON.stringify(
    {
      name: name,
      transport: "http",
      endpoint: url,
      auth: "session-forwarding",
    },
    null,
    2,
  );
});

async function copySnippet() {
  try {
    // 1. Audit trail tracking
    await $fetch("/api/audit/track", {
      method: "POST",
      body: {
        path: props.path || "/",
        title: props.title,
        action: "mcp_connect",
        metadata: {
          client: selectedClient.value,
          scope: scope.value,
          url: mcpUrl.value,
        },
      },
    }).catch(() => {});

    // 2. Clipboard copy
    await navigator.clipboard.writeText(clientConfigSnippet.value);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch (err) {
    console.error("Copy failed:", err);
  }
}

let returnFocusTo: HTMLElement | null = null;

function restoreFocus(event: Event) {
  if (!returnFocusTo?.isConnected) return;
  event.preventDefault();
  returnFocusTo.focus();
  returnFocusTo = null;
}

function openModal(returnTo?: HTMLElement | Event) {
  returnFocusTo = returnTo instanceof HTMLElement ? returnTo : null;
  isOpen.value = true;
  // Audit trail tracking
  $fetch("/api/audit/track", {
    method: "POST",
    body: {
      path: props.path || "/",
      title: props.title,
      action: "mcp_connect",
      metadata: { trigger: "modal_open", spaceId: props.spaceId },
    },
  }).catch(() => {});
}

defineExpose({ open: openModal });
</script>

<template>
  <div>
    <!-- Trigger Button slot -->
    <slot :open="openModal">
      <Button
        class="rounded px-2 py-1 text-xs text-muted hover:text-highlighted cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
        @click="openModal"
      >
        Подключить в агента (MCP)
      </Button>
    </slot>

    <UModal
      v-model:open="isOpen"
      :content="{ onCloseAutoFocus: restoreFocus }"
      title="Подключение к ИИ-агенту через MCP"
      :ui="{
        overlay: 'fixed inset-0 bg-black/60 z-50',
        content:
          'sm:max-w-xl p-0 overflow-hidden rounded-xl border border-default bg-white dark:bg-[#161616] z-50',
      }"
    >
      <template #content>
        <div class="flex flex-col max-h-[85vh] bg-white dark:bg-[#161616] text-default">
          <div
            class="flex items-center justify-between p-4 border-b border-default bg-muted/15 shrink-0"
          >
            <h2 class="text-sm font-medium text-highlighted">
              Подключение к ИИ-агенту через MCP
            </h2>
            <Button
              aria-label="Закрыть"
              class="rounded p-1 text-muted hover:text-highlighted hover:bg-elevated cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
              @click="isOpen = false"
            >
              <UIcon name="i-lucide-x" class="size-4" aria-hidden="true" />
            </Button>
          </div>

          <div class="overflow-y-auto p-5 space-y-5 flex-1 overscroll-contain">
            <div class="space-y-2">
              <span id="mcp-scope-label" class="block text-xs text-muted">
                Область видимости для агента
              </span>
              <SegmentedControl
                v-model:value="scope"
                aria-labelledby="mcp-scope-label"
                class="grid grid-cols-1 sm:grid-cols-3 gap-2"
              >
                <SegmentedControlItem
                  v-for="item in scopeItems"
                  :key="item.value"
                  :value="item.value"
                  :class="scopeItemClass"
                >
                  {{ item.label }}
                </SegmentedControlItem>
              </SegmentedControl>
              <p class="text-[11px] text-muted truncate">
                {{ scopeHint }}
              </p>
            </div>

            <div class="space-y-2">
              <span id="mcp-client-label" class="block text-xs text-muted">
                ИИ-клиент или среда
              </span>
              <SegmentedControl
                v-model:value="selectedClient"
                aria-labelledby="mcp-client-label"
                class="flex items-center gap-1.5 p-1 rounded-lg bg-muted/40 border border-default overflow-x-auto"
              >
                <SegmentedControlItem
                  v-for="client in clients"
                  :key="client.value"
                  :value="client.value"
                  class="px-3 py-1 rounded border border-transparent text-xs text-muted whitespace-nowrap cursor-pointer hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary data-checked:bg-white dark:data-checked:bg-[#222222] data-checked:text-highlighted data-checked:border-default/60"
                >
                  {{ client.label }}
                </SegmentedControlItem>
              </SegmentedControl>
            </div>

            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs px-1">
                <span class="text-muted">Конфигурация MCP сервера</span>
                <Button
                  class="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs text-muted hover:text-highlighted hover:bg-elevated cursor-pointer focus-visible:outline-2 focus-visible:outline-primary data-pending:opacity-60"
                  @click="copySnippet"
                >
                  {{ copied ? "Скопировано" : "Скопировать конфигурацию" }}
                </Button>
              </div>

              <pre
                class="m-0 p-3.5 rounded-lg border border-neutral-700/60 bg-[#18181b] text-neutral-100 font-mono text-xs overflow-x-auto select-all leading-relaxed"
              >{{ clientConfigSnippet }}</pre>
            </div>

            <div
              class="p-3 rounded-lg border border-default bg-muted/20 text-xs text-muted space-y-1.5"
            >
              <div class="text-highlighted">Безопасность и авторизация</div>
              <p class="leading-relaxed">
                Агент получает доступ только для чтения к выбранной области.
                Запросы авторизуются по политикам Keycloak и правам вашей
                учётной записи.
              </p>
            </div>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
