<script setup lang="ts">
const props = defineProps<{
  path?: string;
  title?: string;
  spaceId?: string;
  spaceLabel?: string;
}>();

const isOpen = ref(false);
const scope = ref<"page" | "space" | "all">("page");
const selectedClient = ref<"opencode" | "claude" | "cursor" | "multica">(
  "opencode",
);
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

function openModal() {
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
      <UButton
        variant="ghost"
        color="neutral"
        size="xs"
        icon="i-lucide-plug"
        class="text-xs text-muted hover:text-highlighted cursor-pointer px-2 py-1"
        @click="openModal"
      >
        Подключить в агента (MCP)
      </UButton>
    </slot>

    <!-- Modal Dialog -->
    <UModal
      v-model:open="isOpen"
      :ui="{
        overlay: 'fixed inset-0 bg-black/60 backdrop-blur-xs z-50',
        content:
          'sm:max-w-xl p-0 overflow-hidden shadow-2xl rounded-xl border border-default bg-white dark:bg-[#161616] z-50',
      }"
    >
      <template #content>
        <div class="flex flex-col max-h-[85vh] bg-white dark:bg-[#161616] text-default">
          <!-- Header -->
          <div
            class="flex items-center justify-between p-4 border-b border-default bg-muted/15 shrink-0"
          >
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-bot" class="size-4 text-primary" />
              <h3 class="text-sm font-medium text-highlighted">
                Подключение к ИИ-агенту через MCP
              </h3>
            </div>
            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-x"
              size="xs"
              class="cursor-pointer"
              @click="isOpen = false"
            />
          </div>

          <!-- Body -->
          <div class="overflow-y-auto p-5 space-y-5 flex-1 overscroll-contain">
            <!-- Scope Selector -->
            <div class="space-y-2">
              <label class="text-xs font-medium text-muted">
                Область видимости для агента:
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  class="p-2.5 rounded-lg border text-left text-xs transition-all flex flex-col gap-1 cursor-pointer"
                  :class="[
                    scope === 'page'
                      ? 'border-primary bg-primary/10 text-highlighted font-medium'
                      : 'border-default bg-muted/30 text-muted hover:text-highlighted hover:border-default/80',
                  ]"
                  @click="scope = 'page'"
                >
                  <span class="flex items-center gap-1.5 text-highlighted">
                    <UIcon
                      name="i-lucide-file-text"
                      class="size-3.5 text-primary"
                    />
                    Эта страница
                  </span>
                  <span class="text-[11px] text-muted truncate">
                    {{ title || path || "Текущая статья" }}
                  </span>
                </button>

                <button
                  v-if="spaceId"
                  type="button"
                  class="p-2.5 rounded-lg border text-left text-xs transition-all flex flex-col gap-1 cursor-pointer"
                  :class="[
                    scope === 'space'
                      ? 'border-primary bg-primary/10 text-highlighted font-medium'
                      : 'border-default bg-muted/30 text-muted hover:text-highlighted hover:border-default/80',
                  ]"
                  @click="scope = 'space'"
                >
                  <span class="flex items-center gap-1.5 text-highlighted">
                    <UIcon
                      name="i-lucide-folder"
                      class="size-3.5 text-primary"
                    />
                    Раздел
                  </span>
                  <span class="text-[11px] text-muted truncate">
                    {{ spaceLabel || spaceId }}
                  </span>
                </button>

                <button
                  type="button"
                  class="p-2.5 rounded-lg border text-left text-xs transition-all flex flex-col gap-1 cursor-pointer"
                  :class="[
                    scope === 'all'
                      ? 'border-primary bg-primary/10 text-highlighted font-medium'
                      : 'border-default bg-muted/30 text-muted hover:text-highlighted hover:border-default/80',
                  ]"
                  @click="scope = 'all'"
                >
                  <span class="flex items-center gap-1.5 text-highlighted">
                    <UIcon
                      name="i-lucide-globe"
                      class="size-3.5 text-primary"
                    />
                    Вся база
                  </span>
                  <span class="text-[11px] text-muted truncate">
                    Все разделы и знания
                  </span>
                </button>
              </div>
            </div>

            <!-- Client Selector Tabs -->
            <div class="space-y-2">
              <label class="text-xs font-medium text-muted">
                Ваш ИИ-клиент или среда:
              </label>
              <div
                class="flex items-center gap-1.5 p-1 rounded-lg bg-muted/40 border border-default overflow-x-auto"
              >
                <button
                  type="button"
                  class="px-3 py-1 rounded text-xs transition-all cursor-pointer whitespace-nowrap"
                  :class="[
                    selectedClient === 'opencode'
                      ? 'bg-white dark:bg-[#222222] text-highlighted shadow-2xs font-medium border border-default/60'
                      : 'text-muted hover:text-highlighted',
                  ]"
                  @click="selectedClient = 'opencode'"
                >
                  OpenCode
                </button>
                <button
                  type="button"
                  class="px-3 py-1 rounded text-xs transition-all cursor-pointer whitespace-nowrap"
                  :class="[
                    selectedClient === 'claude'
                      ? 'bg-white dark:bg-[#222222] text-highlighted shadow-2xs font-medium border border-default/60'
                      : 'text-muted hover:text-highlighted',
                  ]"
                  @click="selectedClient = 'claude'"
                >
                  Claude Desktop
                </button>
                <button
                  type="button"
                  class="px-3 py-1 rounded text-xs transition-all cursor-pointer whitespace-nowrap"
                  :class="[
                    selectedClient === 'cursor'
                      ? 'bg-white dark:bg-[#222222] text-highlighted shadow-2xs font-medium border border-default/60'
                      : 'text-muted hover:text-highlighted',
                  ]"
                  @click="selectedClient = 'cursor'"
                >
                  Cursor / VS Code
                </button>
                <button
                  type="button"
                  class="px-3 py-1 rounded text-xs transition-all cursor-pointer whitespace-nowrap"
                  :class="[
                    selectedClient === 'multica'
                      ? 'bg-white dark:bg-[#222222] text-highlighted shadow-2xs font-medium border border-default/60'
                      : 'text-muted hover:text-highlighted',
                  ]"
                  @click="selectedClient = 'multica'"
                >
                  Multica
                </button>
              </div>
            </div>

            <!-- Config Snippet Box: High contrast in both light & dark modes -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs px-1">
                <span class="text-muted">Конфигурация MCP сервера:</span>
                <UButton
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
                  class="cursor-pointer text-xs"
                  @click="copySnippet"
                >
                  {{ copied ? "Скопировано!" : "Скопировать" }}
                </UButton>
              </div>

              <div
                class="relative rounded-lg overflow-hidden border border-neutral-700/60 shadow-inner"
              >
                <pre
                  class="m-0 p-3.5 bg-[#18181b] text-neutral-100 font-mono text-xs overflow-x-auto select-all leading-relaxed"
                  >{{ clientConfigSnippet }}</pre>
              </div>
            </div>

            <!-- Security & Capabilities Note -->
            <div
              class="p-3 rounded-lg border border-default bg-muted/20 text-xs text-muted space-y-1.5"
            >
              <div
                class="flex items-center gap-1.5 font-medium text-highlighted"
              >
                <UIcon
                  name="i-lucide-shield-check"
                  class="size-4 text-emerald-500"
                />
                Безопасность и авторизация
              </div>
              <p class="leading-relaxed">
                Агент получает безопасный доступ
                <strong>только для чтения</strong> (read-only) к запрашиваемому
                разделу. Любые запросы авторизуются в соответствии с политиками
                Keycloak и правами доступа вашей учетной записи.
              </p>
            </div>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
