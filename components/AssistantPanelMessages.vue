<script setup lang="ts">
import type { ToolUIPart, DynamicToolUIPart, UIMessage } from "ai";
import { isToolUIPart, isReasoningUIPart, isTextUIPart } from "ai";
import { isPartStreaming, isToolStreaming } from "@nuxt/ui/utils/ai";
import { useAssistantChat } from "~/composables/useAssistantChat";
import AssistantComark from "./AssistantComark";

const props = defineProps<{
  storedMessages: UIMessage[];
}>();

const { chatMessages, status, askQuestion } = useAssistantChat(
  props.storedMessages,
);

type ToolPart = ToolUIPart | DynamicToolUIPart;

export interface DocSource {
  title: string;
  path: string;
  status?: string;
  review_before?: string;
  statusInfo: {
    type: "actual" | "expired" | "draft";
    label: string;
    badgeClass: string;
    dotClass: string;
    tooltip: string;
  };
}

function getToolParts(parts: any[]): ToolPart[] {
  return parts.filter(isToolUIPart) as ToolPart[];
}

function getReasoningParts(parts: any[]) {
  return parts.filter(isReasoningUIPart);
}

function hasStreamingTool(toolParts: ToolPart[]): boolean {
  return toolParts.some(
    (p) =>
      isToolStreaming(p) ||
      p.state === "input-streaming" ||
      p.state === "calling",
  );
}

// Determines if a text part is an intermediate step (emitted before or between tool calls)
function isIntermediateText(part: any, index: number, parts: any[]): boolean {
  if (!isTextUIPart(part)) return false;
  // If there is any tool call after this text part, it's intermediate commentary
  for (let i = index + 1; i < parts.length; i++) {
    if (isToolUIPart(parts[i])) return true;
  }
  return false;
}

// Returns only the final text parts that should be displayed to the user
function getFinalTextParts(parts: any[]) {
  return parts.filter(
    (part, idx) => isTextUIPart(part) && !isIntermediateText(part, idx, parts),
  );
}

function parseOutputPayload(rawOutput: any): any[] {
  if (!rawOutput) return [];
  if (Array.isArray(rawOutput)) return rawOutput;

  if (typeof rawOutput === "object") {
    if (Array.isArray(rawOutput.content)) {
      const items: any[] = [];
      for (const c of rawOutput.content) {
        if (typeof c === "string") {
          try {
            const parsed = JSON.parse(c);
            if (Array.isArray(parsed)) items.push(...parsed);
            else if (parsed) items.push(parsed);
          } catch {}
        } else if (c && typeof c === "object") {
          if (c.type === "text" && typeof c.text === "string") {
            try {
              const parsed = JSON.parse(c.text);
              if (Array.isArray(parsed)) items.push(...parsed);
              else if (parsed) items.push(parsed);
            } catch {
              items.push(c);
            }
          } else {
            items.push(c);
          }
        }
      }
      return items;
    }
    if (rawOutput.title || rawOutput.path) return [rawOutput];
    if (Array.isArray(rawOutput.pages)) return rawOutput.pages;
  }
  return [];
}

function getDocStatusInfo(doc: { status?: string; review_before?: string }) {
  const isDeprecated = doc.status === "deprecated";
  let isExpired = false;
  if (doc.review_before) {
    const t = new Date(doc.review_before).getTime();
    if (!isNaN(t) && t < Date.now()) {
      isExpired = true;
    }
  }

  if (isDeprecated || isExpired) {
    return {
      type: "expired" as const,
      label: isExpired ? "Протухший" : "Устаревший",
      badgeClass:
        "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25",
      dotClass: "bg-rose-500",
      tooltip: isExpired
        ? `Срок пересмотра истёк (${doc.review_before})`
        : "Документ устарел",
    };
  }

  if (doc.status === "draft") {
    return {
      type: "draft" as const,
      label: "Черновик",
      badgeClass:
        "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25",
      dotClass: "bg-amber-500",
      tooltip: "Документ в статусе черновика",
    };
  }

  return {
    type: "actual" as const,
    label: "Актуальный",
    badgeClass:
      "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
    dotClass: "bg-emerald-500",
    tooltip: doc.review_before
      ? `Актуален до ${doc.review_before}`
      : "Документ актуален",
  };
}

// Extract internal KB sources from get-page tool results and referenced links
function getMessageSources(msg: UIMessage): DocSource[] {
  const sourcesMap = new Map<string, DocSource>();
  const toolParts = getToolParts(msg.parts);

  // 1. Direct sources: ONLY from get-page tool calls (materials actually opened and read)
  for (const part of toolParts) {
    if (part.state !== "output-available" || !part.output) continue;
    if (part.toolName !== "get-page") continue;

    const items = parseOutputPayload(part.output);
    for (const item of items) {
      if (typeof item === "object" && item !== null) {
        const title = item.title || item.name;
        const path = item.path || (part.input as any)?.path;
        if (
          path &&
          typeof path === "string" &&
          path.startsWith("/") &&
          title !== "Okf Authors"
        ) {
          if (!sourcesMap.has(path)) {
            sourcesMap.set(path, {
              title: title || path,
              path,
              status: item.status,
              review_before: item.review_before,
              statusInfo: getDocStatusInfo(item),
            });
          }
        }
      }
    }
  }

  // 2. Also check if the agent explicitly cited any internal document link in the text: [Title](/path)
  const finalTexts = getFinalTextParts(msg.parts)
    .map((p: any) => p.text)
    .join("\n");
  const linkRegex = /\[([^\]]+)\]\((\/[^)]+)\)/g;
  let match;
  while ((match = linkRegex.exec(finalTexts)) !== null) {
    const title = match[1].trim();
    const path = match[2].trim();
    // Skip anchor or API links
    if (
      path.startsWith("/") &&
      !path.startsWith("/api") &&
      !sourcesMap.has(path)
    ) {
      sourcesMap.set(path, {
        title,
        path,
        status: "stable",
        statusInfo: getDocStatusInfo({ status: "stable" }),
      });
    }
  }

  return Array.from(sourcesMap.values());
}

// Clean response text: strip internal KB links from text body and remove trailing "Источники" sections
function formatAnswerBody(text: string): string {
  if (!text) return "";

  // 1. Remove trailing sources section if generated
  let cleaned = text
    .replace(
      /(?:\r?\n)+(?:##?\s*(?:Источники|Использованные материалы|Ссылки на материалы|Материалы базы знаний)[\s\S]*$)/i,
      "",
    )
    .replace(/(?:\r?\n)+\*{1,2}(?:Источники|Материалы):\*{1,2}[\s\S]*$/i, "");

  // 2. Strip internal markdown links [Text](/internal-path) -> Text (so links are only in the Sources block)
  cleaned = cleaned.replace(/\[([^\]]+)\]\((\/[a-zA-Z0-9_\-\/]+)\)/g, "$1");

  return cleaned.trim();
}

const quickQuestions = [
  {
    icon: "i-lucide-sparkles",
    label: "Обзор корпоративных ИИ-инструментов",
    query:
      "Сделай краткий обзор всех доступных корпоративных инструментов ИИ: платформа, VSCode, Excel, n8n и Multica.",
  },
  {
    icon: "i-lucide-cpu",
    label: "Какие модели Claude доступны?",
    query:
      "Какие модели Claude подключены в компании, сколько стоят и какую выбрать под рабочие задачи?",
  },
  {
    icon: "i-lucide-user-check",
    label: "Как зарегистрироваться в ИИ-платформе?",
    query:
      "Как новому сотруднику зарегистрироваться в корпоративной ИИ-платформе и получить доступ?",
  },
  {
    icon: "i-lucide-file-spreadsheet",
    label: "Материалы для экспертизы ГКЗ",
    query:
      "Что входит в комплект материалов отчета с подсчетом запасов для ФБУ ГКЗ?",
  },
  {
    icon: "i-lucide-layers",
    label: "Стадии и гейты ГОК",
    query:
      "Какие стадии и гейты (Gate 0–5) определены стандартом управления проектами ГОК?",
  },
];
</script>

<template>
  <div class="flex flex-col flex-1 min-h-0">
    <!-- Messages list -->
    <div v-if="chatMessages.length" class="flex flex-col gap-4 py-1">
      <div
        v-for="msg in chatMessages"
        :key="msg.id"
        class="flex flex-col gap-1.5"
      >
        <!-- User message -->
        <div v-if="msg.role === 'user'" class="flex justify-end">
          <div
            class="max-w-[85%] rounded-xl rounded-tr-xs bg-muted/70 dark:bg-[#222222] border border-default/60 px-3.5 py-2 text-[13.5px] leading-relaxed text-highlighted shadow-2xs"
          >
            <template v-for="(part, pIdx) in msg.parts" :key="pIdx">
              <p
                v-if="isTextUIPart(part)"
                class="whitespace-pre-wrap select-text"
              >
                {{ part.text }}
              </p>
            </template>
          </div>
        </div>

        <!-- Assistant message -->
        <div
          v-else-if="msg.role === 'assistant'"
          class="flex flex-col gap-1.5 text-default"
        >
          <!-- Assistant badge / header -->
          <div class="flex items-center gap-1.5 text-xs text-muted">
            <span class="size-1.5 rounded-full bg-primary/70" />
            <span class="font-medium text-xs text-muted">Ассистент</span>
          </div>

          <!-- Active Search / Tool calling status badge -->
          <div
            v-if="hasStreamingTool(getToolParts(msg.parts))"
            class="pl-1 py-1"
          >
            <div
              class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/30 border border-default/60 text-xs text-muted animate-pulse select-none"
            >
              <UIcon
                name="i-lucide-loader-2"
                class="size-3.5 animate-spin text-primary shrink-0"
              />
              <span class="font-medium text-highlighted"
                >Ищу в базе знаний...</span
              >
            </div>
          </div>

          <!-- Completed tool calls summary disclosure -->
          <div v-else-if="getToolParts(msg.parts).length > 0" class="pl-1">
            <details class="group my-0.5 text-xs select-none">
              <summary
                class="cursor-pointer inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted/20 hover:bg-muted/40 border border-default/50 text-muted hover:text-highlighted transition-colors"
              >
                <UIcon
                  name="i-lucide-book-open"
                  class="size-3 text-muted shrink-0"
                />
                <span class="text-[11.5px]">
                  Поиск в базе знаний завершён ({{
                    getToolParts(msg.parts).length
                  }})
                </span>
                <UIcon
                  name="i-lucide-chevron-down"
                  class="size-3 text-muted group-open:rotate-180 transition-transform shrink-0 ms-1"
                />
              </summary>
            </details>
          </div>

          <!-- Reasoning (Thinking steps) -->
          <div
            v-for="(part, rIdx) in getReasoningParts(msg.parts)"
            :key="`r-${rIdx}`"
            class="pl-1"
          >
            <details class="group my-0.5 text-xs text-muted">
              <summary
                class="cursor-pointer inline-flex items-center gap-1.5 text-muted hover:text-highlighted py-0.5 transition-colors"
              >
                <UIcon
                  name="i-lucide-brain"
                  class="size-3 text-muted shrink-0"
                />
                <span class="text-[11.5px]">Ход рассуждения</span>
                <UIcon
                  name="i-lucide-chevron-down"
                  class="size-3 text-muted group-open:rotate-180 transition-transform shrink-0"
                />
              </summary>
              <div
                class="mt-1 p-2 rounded-lg border border-default/50 bg-muted/15 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-muted"
              >
                {{ (part as any).text }}
              </div>
            </details>
          </div>

          <!-- Main Text: rendered cleanly via Comark without intermediate chatter -->
          <div
            v-if="!hasStreamingTool(getToolParts(msg.parts))"
            class="space-y-2 pl-0.5 mt-0.5"
          >
            <template
              v-for="(part, pIdx) in getFinalTextParts(msg.parts)"
              :key="`t-${pIdx}`"
            >
              <div
                v-if="part.text && part.text.length > 0"
                class="comark-content select-text"
              >
                <AssistantComark
                  :value="formatAnswerBody(part.text)"
                  :streaming="isPartStreaming(part)"
                />
              </div>
            </template>
          </div>

          <!-- Sources Element: Separate card under answer with freshness badges -->
          <div
            v-if="
              !hasStreamingTool(getToolParts(msg.parts)) &&
              getFinalTextParts(msg.parts).some((p: any) => p.text) &&
              getMessageSources(msg).length > 0
            "
            class="mt-2.5 pt-2.5 border-t border-default/60 flex flex-col gap-1.5 pl-0.5"
          >
            <div
              class="flex items-center gap-1.5 text-xs font-medium text-muted select-none"
            >
              <UIcon name="i-lucide-bookmark" class="size-3.5 text-muted" />
              <span>Источники ответа</span>
              <span class="text-[10px] text-muted font-normal"
                >({{ getMessageSources(msg).length }})</span
              >
            </div>

            <div class="flex flex-col gap-1.5 mt-0.5">
              <NuxtLink
                v-for="source in getMessageSources(msg)"
                :key="source.path"
                :to="source.path"
                class="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-default/60 bg-muted/20 hover:bg-muted/40 hover:border-default transition-all text-xs cursor-pointer"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <UIcon
                    name="i-lucide-file-text"
                    class="size-3.5 text-muted group-hover:text-primary shrink-0 transition-colors"
                  />
                  <span
                    class="text-xs font-medium text-highlighted truncate group-hover:text-primary transition-colors"
                  >
                    {{ source.title }}
                  </span>
                </div>

                <!-- Status Badge -->
                <span
                  class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] font-medium border shrink-0"
                  :class="source.statusInfo.badgeClass"
                  :title="source.statusInfo.tooltip"
                >
                  <span
                    class="size-1.5 rounded-full"
                    :class="source.statusInfo.dotClass"
                  />
                  {{ source.statusInfo.label }}
                </span>
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>

      <!-- Thinking indicator when prompt is submitted and awaiting first response -->
      <div v-if="status === 'submitted'" class="pl-1 py-1">
        <div
          class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/30 border border-default/60 text-xs text-muted animate-pulse select-none"
        >
          <UIcon
            name="i-lucide-sparkles"
            class="size-3.5 animate-pulse text-primary shrink-0"
          />
          <span class="font-medium text-highlighted">Думаю...</span>
        </div>
      </div>
    </div>

    <!-- Empty State: Welcome & Quick Prompt Chips -->
    <div
      v-else
      class="flex flex-col items-center justify-center py-6 px-3 text-center my-auto"
    >
      <div
        class="size-11 rounded-full bg-primary/10 flex items-center justify-center mb-3"
      >
        <UIcon name="i-lucide-sparkles" class="size-5 text-primary" />
      </div>

      <h3 class="text-sm font-medium text-highlighted mb-1">
        Ассистент базы знаний
      </h3>
      <p class="text-xs text-muted max-w-xs mb-6 leading-relaxed">
        Задайте вопрос по корпоративным инструментам, моделям, регламентам и
        проектам.
      </p>

      <!-- Quick prompts -->
      <div class="w-full flex flex-col gap-1.5 text-left">
        <div class="text-xs font-medium text-dimmed px-1 mb-1">
          Быстрые вопросы
        </div>
        <button
          v-for="(item, idx) in quickQuestions"
          :key="idx"
          type="button"
          class="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-default bg-muted/20 hover:bg-muted/50 hover:border-default-hover text-xs text-default hover:text-highlighted transition-all text-left group cursor-pointer"
          @click="askQuestion(item.query)"
        >
          <UIcon
            :name="item.icon"
            class="size-4 text-muted group-hover:text-primary shrink-0 transition-colors"
          />
          <span class="truncate flex-1">{{ item.label }}</span>
          <UIcon
            name="i-lucide-arrow-right"
            class="size-3 text-muted opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          />
        </button>
      </div>
    </div>
  </div>
</template>
