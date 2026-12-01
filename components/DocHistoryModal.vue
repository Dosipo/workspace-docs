<script setup lang="ts">
import { Button } from "@ui-sdk/vue/button";
const props = defineProps<{
  path: string;
  title?: string;
}>();

const isOpen = ref(false);
const loading = ref(false);
const historyData = ref<{
  created?: string | null;
  created_by?: { id: string; name: string } | null;
  updated?: string | null;
  updated_by?: { id: string; name: string } | null;
  contributors?: Array<{ id: string; name: string }>;
  commits?: Array<{
    hash: string;
    author: string;
    email: string;
    date: string;
    message: string;
    additions?: number;
    deletions?: number;
  }>;
} | null>(null);

// Detailed commit view state
const selectedCommit = ref<string | null>(null);
const loadingDiff = ref(false);
const commitDetail = ref<{
  hash: string;
  author: string;
  date: string;
  message: string;
  additions: number;
  deletions: number;
  diffLines: Array<{
    type: "header" | "hunk" | "add" | "del" | "normal";
    text: string;
    oldLine?: number;
    newLine?: number;
  }>;
} | null>(null);

async function loadHistory() {
  if (historyData.value) return;
  loading.value = true;
  try {
    // 1. Audit trail logging
    await $fetch("/api/audit/track", {
      method: "POST",
      body: {
        path: props.path,
        title: props.title,
        action: "view_history",
        metadata: { trigger: "modal_history_open" },
      },
    }).catch(() => {});

    // 2. Fetch history
    const data = await $fetch("/api/knowledge/history", {
      query: { path: props.path },
    });
    historyData.value = data as any;
  } catch (err) {
    console.error("Failed to load history:", err);
  } finally {
    loading.value = false;
  }
}

async function selectCommit(hash: string) {
  if (hash === "draft" || hash === "latest") return;
  selectedCommit.value = hash;
  loadingDiff.value = true;
  commitDetail.value = null;

  try {
    // Trace commit drill-down
    await $fetch("/api/audit/track", {
      method: "POST",
      body: {
        path: props.path,
        title: props.title,
        action: "view_history",
        metadata: { trigger: "commit_drill_down", commit: hash },
      },
    }).catch(() => {});

    const detail = await $fetch("/api/knowledge/history", {
      query: { path: props.path, commit: hash },
    });
    commitDetail.value = detail as any;
  } catch (err) {
    console.error("Failed to load commit detail:", err);
  } finally {
    loadingDiff.value = false;
  }
}

function backToList() {
  selectedCommit.value = null;
  commitDetail.value = null;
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
  selectedCommit.value = null;
  commitDetail.value = null;
  loadHistory();
}

defineExpose({ open: openModal });
</script>

<template>
  <div>
    <!-- Trigger Button (can be wrapped or triggered programmatically) -->
    <slot :open="openModal">
      <Button
        class="rounded px-2 py-1 text-xs text-muted hover:text-highlighted cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
        @click="openModal"
      >
        История изменений
      </Button>
    </slot>

    <!-- Modal Dialog -->
    <UModal
      v-model:open="isOpen"
      :content="{ onCloseAutoFocus: restoreFocus }"
      title="История изменений страницы"
      :ui="{
        overlay: 'fixed inset-0 bg-black/60 backdrop-blur-xs z-50',
        content:
          'sm:max-w-2xl lg:max-w-3xl p-0 overflow-hidden rounded-xl border border-default bg-white dark:bg-[#161616] z-50',
      }"
    >
      <template #content>
        <div class="flex flex-col max-h-[85vh] bg-white dark:bg-[#161616] text-default">
          <!-- Header -->
          <div
            class="flex items-center justify-between p-4 border-b border-default bg-muted/15 shrink-0"
          >
            <div class="flex items-center gap-2">
              <Button
                v-if="selectedCommit"
                aria-label="К списку изменений"
                class="-ml-1 mr-1 rounded p-1 text-muted hover:text-highlighted hover:bg-elevated cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                @click="backToList"
              >
                <UIcon name="i-lucide-arrow-left" class="size-4" aria-hidden="true" />
              </Button>
              <h2 class="text-sm font-medium text-highlighted">
                {{
                  selectedCommit
                    ? `Изменения в коммите ${selectedCommit}`
                    : "История изменений страницы"
                }}
              </h2>
            </div>
            <Button
              aria-label="Закрыть"
              class="rounded p-1 text-muted hover:text-highlighted hover:bg-elevated cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
              @click="isOpen = false"
            >
              <UIcon name="i-lucide-x" class="size-4" aria-hidden="true" />
            </Button>
          </div>

          <!-- Body -->
          <div class="overflow-y-auto p-5 space-y-5 flex-1 overscroll-contain">
            <!-- Loading state -->
            <div v-if="loading" class="py-12 text-center text-xs text-muted">
              Загрузка истории правок из Git...
            </div>

            <!-- View 1: Detailed Diff for Selected Commit -->
            <template v-else-if="selectedCommit">
              <div
                v-if="loadingDiff"
                class="py-12 text-center text-xs text-muted"
              >
                Загрузка diff коммита {{ selectedCommit }}...
              </div>

              <div v-else-if="commitDetail" class="space-y-4">
                <!-- Commit Meta Box -->
                <div
                  class="p-3.5 rounded-lg border border-default bg-muted/20 space-y-2"
                >
                  <div
                    class="flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div class="flex items-center gap-2">
                      <span
                        class="font-mono text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded"
                      >
                        {{ commitDetail.hash }}
                      </span>
                      <span class="font-medium text-highlighted">
                        {{ commitDetail.author }}
                      </span>
                    </div>
                    <span class="text-muted">
                      {{ commitDetail.date }}
                    </span>
                  </div>

                  <!-- Commit message -->
                  <p
                    class="text-xs text-highlighted whitespace-pre-wrap font-mono leading-relaxed bg-default/40 p-2.5 rounded border border-default/50"
                  >
                    {{ commitDetail.message }}
                  </p>

                  <!-- Diff Stats -->
                  <div class="flex items-center gap-3 text-xs pt-1">
                    <span class="text-muted">Изменения в файле:</span>
                    <span
                      class="text-emerald-600 dark:text-emerald-400 font-medium"
                    >
                      +{{ commitDetail.additions }}
                    </span>
                    <span class="text-rose-600 dark:text-rose-400 font-medium">
                      -{{ commitDetail.deletions }}
                    </span>
                  </div>
                </div>

                <!-- Git Diff Viewer -->
                <div
                  class="border border-default rounded-lg overflow-hidden font-mono text-xs"
                >
                  <div
                    class="p-2 border-b border-default bg-muted/40 flex items-center justify-between text-muted text-[11px]"
                  >
                    <span class="flex items-center gap-1.5">
                      <UIcon name="i-lucide-file-code" class="size-3.5" />
                      Сравнение версий (Diff)
                    </span>
                    <span>Унифицированный формат (3 строки контекста)</span>
                  </div>

                  <div
                    class="overflow-x-auto bg-[#fafafa] dark:bg-[#111111] max-h-[460px] overflow-y-auto divide-y divide-default/30 select-text"
                  >
                    <div
                      v-for="(line, idx) in commitDetail.diffLines"
                      :key="`${commitDetail.hash}:${idx}`"
                      class="flex items-stretch text-[12px] leading-5 font-mono"
                      :class="[
                        line.type === 'add'
                          ? 'bg-emerald-500/10 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                          : line.type === 'del'
                            ? 'bg-rose-500/10 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                            : line.type === 'hunk'
                              ? 'bg-primary/10 text-primary font-medium py-0.5'
                              : line.type === 'header'
                                ? 'bg-muted/40 text-muted/70 text-[11px]'
                                : 'text-default',
                      ]"
                    >
                      <!-- Old Line Number -->
                      <span
                        class="w-10 px-2 py-0.5 text-right select-none text-[11px] text-muted/50 border-r border-default/30 shrink-0"
                      >
                        {{ line.oldLine || "" }}
                      </span>

                      <!-- New Line Number -->
                      <span
                        class="w-10 px-2 py-0.5 text-right select-none text-[11px] text-muted/50 border-r border-default/30 shrink-0"
                      >
                        {{ line.newLine || "" }}
                      </span>

                      <!-- Marker +/- -->
                      <span
                        class="w-6 px-1.5 py-0.5 text-center select-none font-medium shrink-0"
                        :class="
                          line.type === 'add'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : line.type === 'del'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-muted/40'
                        "
                      >
                        {{
                          line.type === "add"
                            ? "+"
                            : line.type === "del"
                              ? "-"
                              : line.type === "hunk"
                                ? "~"
                                : " "
                        }}
                      </span>

                      <!-- Line content -->
                      <span class="px-2 py-0.5 whitespace-pre flex-1 font-mono">
                        {{ line.text }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- View 2: Commits List & Summary -->
            <template v-else-if="historyData">
              <!-- Contributors List -->
              <div
                v-if="historyData.contributors?.length"
                class="p-3 rounded-lg border border-default bg-muted/20 flex items-center justify-between gap-3 flex-wrap text-xs"
              >
                <span class="text-muted flex items-center gap-1.5">
                  <UIcon name="i-lucide-users" class="size-3.5" />
                  Участники документа:
                </span>
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="c in historyData.contributors"
                    :key="c.id"
                    class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-default border border-default text-highlighted"
                  >
                    <UIcon
                      :name="
                        c.id.startsWith('human:')
                          ? 'i-lucide-user'
                          : 'i-lucide-bot'
                      "
                      class="size-3 text-muted"
                    />
                    {{ c.name }}
                  </span>
                </div>
              </div>

              <!-- Commits timeline -->
              <div class="space-y-3">
                <div
                  class="flex items-center justify-between px-1 text-xs text-muted"
                >
                  <span class="font-medium">
                    Журнал коммитов ({{ historyData.commits?.length || 0 }})
                  </span>
                  <span>Нажмите на коммит для просмотра изменений (diff)</span>
                </div>

                <div
                  v-if="!historyData.commits?.length"
                  class="text-xs text-muted py-6 text-center"
                >
                  Нет зафиксированных изменений в Git
                </div>

                <div v-else class="space-y-2">
                  <Button
                    v-for="commit in historyData.commits"
                    :key="commit.hash"
                    class="w-full p-3 rounded-lg border border-default bg-elevated/40 hover:bg-elevated hover:border-default/80 text-left transition-colors flex flex-col gap-1.5 cursor-pointer group focus-visible:outline-2 focus-visible:outline-primary"
                    @click="selectCommit(commit.hash)"
                  >
                    <div
                      class="flex items-center justify-between text-xs gap-2"
                    >
                      <div class="flex items-center gap-2 truncate">
                        <span
                          class="font-mono text-[11px] text-primary bg-primary/10 px-1.5 py-0.5 rounded"
                        >
                          {{ commit.hash }}
                        </span>
                        <span
                          class="font-medium text-highlighted truncate group-hover:text-primary transition-colors"
                        >
                          {{ commit.author }}
                        </span>
                      </div>

                      <div class="flex items-center gap-2 shrink-0">
                        <!-- Stats pill -->
                        <span
                          v-if="commit.additions || commit.deletions"
                          class="text-[11px] font-mono flex items-center gap-1"
                        >
                          <span
                            v-if="commit.additions"
                            class="text-emerald-600 dark:text-emerald-400"
                            >+{{ commit.additions }}</span
                          >
                          <span
                            v-if="commit.deletions"
                            class="text-rose-600 dark:text-rose-400"
                            >-{{ commit.deletions }}</span
                          >
                        </span>
                        <span class="text-[11px] text-muted">
                          {{ commit.date }}
                        </span>
                        <UIcon
                          name="i-lucide-chevron-right"
                          class="size-3.5 text-muted group-hover:text-highlighted group-hover:translate-x-0.5 transition-all"
                        />
                      </div>
                    </div>

                    <p
                      class="text-xs text-muted leading-relaxed line-clamp-2 select-text font-mono"
                    >
                      {{ commit.message }}
                    </p>
                  </Button>
                </div>
              </div>
            </template>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
