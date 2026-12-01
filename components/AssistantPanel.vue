<script setup lang="ts">
import { Button } from "@ui-sdk/vue/button";
import AssistantPanelMessages from "./AssistantPanelMessages.vue";
import AssistantPanelPrompt from "docus/modules/assistant/runtime/components/AssistantPanelPrompt.vue";

const { isOpen, isStudioExpanded, messages } = useAssistant();
const storedMessages = messages.value;

const open = computed({
  get: () => isOpen.value && !isStudioExpanded.value,
  set: (value) => {
    if (!isStudioExpanded.value) {
      isOpen.value = value;
    }
  },
});

const hasOpened = ref(open.value);
watch(open, (value) => {
  if (value) hasOpened.value = true;
});

// Pop-up modes: 'normal' | 'expanded' | 'minimized'
const viewMode = ref<"normal" | "expanded" | "minimized">("normal");

const canClear = computed(() => messages.value.length > 0);

function clearMessages() {
  messages.value = [];
}

function close() {
  open.value = false;
  viewMode.value = "normal";
}

function toggleExpand() {
  viewMode.value = viewMode.value === "expanded" ? "normal" : "expanded";
}

function toggleMinimize() {
  viewMode.value = viewMode.value === "minimized" ? "normal" : "minimized";
}

defineShortcuts({
  meta_i: {
    handler: () => {
      open.value = !open.value;
      if (open.value && viewMode.value === "minimized") {
        viewMode.value = "normal";
      }
    },
    usingInput: true,
  },
});
</script>

<template>
  <ClientOnly>
    <Teleport to="body">
      <!-- Floating Trigger Button in bottom-right corner when closed -->
      <Transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="opacity-0 scale-90 translate-y-2"
        enter-to-class="opacity-100 scale-100 translate-y-0"
        leave-active-class="transition duration-100 ease-in"
        leave-from-class="opacity-100 scale-100 translate-y-0"
        leave-to-class="opacity-0 scale-90 translate-y-2"
      >
        <div v-if="!open" class="fixed bottom-5 right-5 z-40 select-none">
          <Button
            class="group flex items-center gap-2.5 px-3.5 py-2 rounded-full border border-default bg-white dark:bg-[#1c1c1c] hover:border-default-hover transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
            aria-keyshortcuts="Meta+I"
            @click="open = true"
          >
            <span class="relative flex size-2 shrink-0" aria-hidden="true">
              <span
                class="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"
              />
              <span
                class="relative inline-flex rounded-full size-2 bg-emerald-500"
              />
            </span>
            <span class="text-xs font-medium text-highlighted">Спросить ИИ</span>
            <span
              class="hidden sm:inline-flex items-center gap-0.5 text-[10px] text-muted font-mono bg-muted/60 dark:bg-[#252525] px-1.5 py-0.5 rounded border border-default/40"
              aria-hidden="true"
            >
              ⌘I
            </span>
          </Button>
        </div>
      </Transition>

      <!-- Floating Pop-up Widget -->
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 translate-y-3 scale-95"
        enter-to-class="opacity-100 translate-y-0 scale-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100 translate-y-0 scale-100"
        leave-to-class="opacity-0 translate-y-3 scale-95"
      >
        <div
          v-if="open"
          class="fixed bottom-5 right-5 z-50 flex flex-col rounded-xl border border-default bg-white dark:bg-[#161616] overflow-hidden transition-all duration-200 select-text"
          :class="[
            viewMode === 'minimized'
              ? 'w-72 h-11'
              : viewMode === 'expanded'
                ? 'w-[740px] max-w-[calc(100vw-2.5rem)] h-[calc(100vh-4.5rem)]'
                : 'w-[440px] max-w-[calc(100vw-2.5rem)] h-[600px] max-h-[calc(100vh-4.5rem)]',
          ]"
          style="opacity: 1 !important"
        >
          <!-- Header -->
          <div
            class="flex items-center justify-between px-3.5 h-11 border-b border-default shrink-0 bg-muted/30 dark:bg-[#1a1a1a] select-none cursor-pointer"
            @dblclick="toggleExpand"
          >
            <!-- Title & Status -->
            <div
              class="flex items-center gap-2 min-w-0"
              @click="viewMode === 'minimized' ? (viewMode = 'normal') : null"
            >
              <span
                class="size-2 rounded-full bg-emerald-500/80 animate-pulse shrink-0"
              />
              <span class="text-xs font-medium text-highlighted truncate">
                Ассистент базы знаний
              </span>
              <span
                class="text-[10px] text-muted font-mono font-normal hidden sm:inline"
              >
                (Claude Haiku · MCP)
              </span>
            </div>

            <!-- Controls -->
            <div class="flex items-center gap-0.5 shrink-0">
              <Button
                v-if="canClear && viewMode !== 'minimized'"
                aria-label="Очистить переписку"
                data-agent-confirm="Удаляет всю переписку с ассистентом"
                class="rounded p-1 text-muted hover:text-highlighted hover:bg-elevated cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                @click="clearMessages"
              >
                <UIcon name="i-lucide-trash-2" class="size-4" aria-hidden="true" />
              </Button>

              <Button
                v-if="viewMode !== 'minimized'"
                :aria-label="
                  viewMode === 'expanded'
                    ? 'Уменьшить окно ассистента'
                    : 'Развернуть окно ассистента'
                "
                class="rounded p-1 text-muted hover:text-highlighted hover:bg-elevated cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                @click="toggleExpand"
              >
                <UIcon
                  :name="
                    viewMode === 'expanded'
                      ? 'i-lucide-minimize-2'
                      : 'i-lucide-maximize-2'
                  "
                  class="size-4"
                  aria-hidden="true"
                />
              </Button>

              <Button
                :aria-label="
                  viewMode === 'minimized'
                    ? 'Показать ассистента'
                    : 'Свернуть ассистента'
                "
                class="rounded p-1 text-muted hover:text-highlighted hover:bg-elevated cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                @click="toggleMinimize"
              >
                <UIcon
                  :name="
                    viewMode === 'minimized'
                      ? 'i-lucide-chevron-up'
                      : 'i-lucide-minus'
                  "
                  class="size-4"
                  aria-hidden="true"
                />
              </Button>

              <Button
                aria-label="Закрыть ассистента"
                class="rounded p-1 text-muted hover:text-highlighted hover:bg-elevated cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                @click="close"
              >
                <UIcon name="i-lucide-x" class="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <!-- Body: Messages (hidden if minimized) -->
          <div
            v-show="viewMode !== 'minimized'"
            class="flex-1 overflow-y-auto px-4 py-3 min-h-0 bg-white dark:bg-[#161616]"
          >
            <AssistantPanelMessages
              v-if="hasOpened"
              :stored-messages="storedMessages"
            />
          </div>

          <!-- Footer: Prompt (hidden if minimized) -->
          <div
            v-show="viewMode !== 'minimized'"
            class="border-t border-default shrink-0 bg-muted/15 dark:bg-[#191919] p-0"
          >
            <AssistantPanelPrompt
              v-if="hasOpened"
              :stored-messages="storedMessages"
            />
          </div>
        </div>
      </Transition>
    </Teleport>
  </ClientOnly>
</template>
