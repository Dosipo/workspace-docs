<script setup lang="ts">
import { useClipboard } from "@vueuse/core";
import { toast } from "@ui-sdk/vue/toast";

const props = defineProps<{ heading?: string; description?: string }>();

const { clusters } = useSpaces();
const { open: openPalette } = useCommandPalette();
const appConfig = useAppConfig();
const { copy } = useClipboard();
const origin = useRequestURL().origin;

const tasks = [
  { label: "Получить доступ к ИИ-платформе", to: "/instrumenty/ii-platforma/registraciya" },
  { label: "Выбрать модель под задачу", to: "/instrumenty/ii-platforma/vybor-modeli" },
  { label: "Подключить Claude Code в VSCode", to: "/instrumenty/vayb-koding/vscode/claude-code" },
  { label: "Пройти гейт проекта ГОК", to: "/proekty-dobychi/gok-standart" },
  { label: "Найти ГОСТ или СП для изысканий", to: "/normativy" },
  { label: "Взять шаблон документа", to: "/spravochnik/shablony" },
];

const endpoints = computed(() => [
  {
    label: "MCP базы знаний",
    url: `${origin}/api/mcp`,
    hint: "поиск, страницы, обратные ссылки, предложение правки",
  },
  { label: "MCP Docus", url: `${origin}/mcp`, hint: "список страниц и чтение страницы" },
  { label: "Карта страниц", url: `${origin}/sitemap.md`, hint: "все страницы со ссылками на Markdown" },
  { label: "Пакет данных", url: `${origin}/datapackage.json`, hint: "описание базы в формате Data Package" },
]);

async function copyUrl(url: string) {
  await copy(url);
  toast.success("Адрес скопирован", { description: url });
}

const repoUrl = computed(() => (appConfig.repo as { url: string }).url);
</script>

<template>
  <div class="not-prose mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-2 pb-12 sm:px-6 lg:px-10">
    <section class="flex flex-col gap-4 pt-4 sm:pt-8">
      <h1 class="text-2xl sm:text-3xl font-medium tracking-tight text-highlighted">
        {{ props.heading ?? appConfig.docus?.title }}
      </h1>
      <p v-if="props.description" class="max-w-2xl text-base/7 text-muted">{{ props.description }}</p>
      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink
          to="/nachalo-raboty/onboarding"
          class="inline-flex h-9 items-center rounded-md bg-inverted px-3.5 text-sm text-inverted hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >Начать работу</NuxtLink>
        <button
          type="button"
          class="inline-flex h-9 items-center gap-2 rounded-md border border-default px-3.5 text-sm text-default hover:bg-elevated cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          @click="openPalette"
        >
          Найти
          <kbd class="rounded border border-default px-1 text-[11px] text-muted">⌘K</kbd>
        </button>
      </div>
    </section>

    <section aria-labelledby="home-spaces">
      <h2 id="home-spaces" class="text-sm text-muted">Разделы</h2>
      <div class="mt-3 grid gap-x-6 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="cluster in clusters" :key="cluster.name">
          <h3 class="border-b border-default pb-1.5 text-xs text-muted">{{ cluster.name }}</h3>
          <ul class="mt-1.5 flex flex-col">
            <li v-for="space in cluster.items" :key="space.id">
              <NuxtLink
                :to="space.to"
                class="group block rounded-md px-2 py-1.5 -mx-2 hover:bg-elevated/60 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span class="flex items-baseline justify-between gap-2">
                  <span
                    class="text-sm"
                    :class="space.status === 'soon' ? 'text-muted' : 'text-highlighted'"
                  >{{ space.label }}</span>
                  <span v-if="space.status === 'soon'" class="shrink-0 text-[11px] text-dimmed">скоро</span>
                </span>
                <span class="mt-0.5 block text-xs/5 text-muted line-clamp-2">{{ space.description }}</span>
              </NuxtLink>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <AskKb />

    <section aria-labelledby="home-tasks">
      <h2 id="home-tasks" class="text-sm text-muted">Частые задачи</h2>
      <ul class="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="task in tasks" :key="task.to">
          <NuxtLink
            :to="task.to"
            class="flex h-full items-center justify-between gap-2 rounded-lg border border-default px-3 py-2.5 text-sm text-default hover:bg-elevated/60 hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary"
          >
            {{ task.label }}
            <UIcon name="i-lucide-arrow-right" class="size-3.5 shrink-0 text-dimmed" aria-hidden="true" />
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section id="dlya-agentov" aria-labelledby="home-agents" class="scroll-mt-24">
      <h2 id="home-agents" class="text-sm text-muted">Для агентов</h2>
      <p class="mt-1 max-w-2xl text-sm/6 text-default">
        Агенты читают базу по тем же правам, что и люди. У каждой страницы есть Markdown-версия:
        добавьте <code class="rounded bg-muted px-1 text-xs">.md</code> к адресу. Метаданные страниц
        описаны в формате <NuxtLink to="/spravochnik/okf" class="underline underline-offset-4 decoration-accented hover:decoration-current">OKF</NuxtLink>.
      </p>
      <ul class="mt-3 divide-y divide-default rounded-lg border border-default">
        <li
          v-for="endpoint in endpoints"
          :key="endpoint.url"
          class="flex flex-col gap-1 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4"
        >
          <span class="text-sm text-highlighted sm:w-40 sm:shrink-0">{{ endpoint.label }}</span>
          <span class="min-w-0 flex-1">
            <code class="block truncate text-xs text-default">{{ endpoint.url }}</code>
            <span class="block text-xs text-muted">{{ endpoint.hint }}</span>
          </span>
          <button
            type="button"
            class="self-start rounded-md border border-default px-2 py-1 text-xs text-muted hover:bg-elevated hover:text-highlighted cursor-pointer focus-visible:outline-2 focus-visible:outline-primary sm:self-center"
            :aria-label="`Скопировать адрес: ${endpoint.label}`"
            @click="copyUrl(endpoint.url)"
          >Скопировать</button>
        </li>
      </ul>
      <p class="mt-2 text-xs/5 text-muted">
        В Multica база подключена как MCP-сервер <code class="rounded bg-muted px-1">kb_read_mcp</code>.
        Чтобы агент получил к нему доступ, напишите по контактам на странице
        <NuxtLink to="/komanda/obrashchenie" class="underline underline-offset-4 decoration-accented hover:decoration-current">«Куда обратиться»</NuxtLink>.
        Ошибку в базе можно отправить
        <a :href="`${repoUrl}/-/issues/new`" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4 decoration-accented hover:decoration-current">задачей в GitLab</a>.
      </p>
    </section>
  </div>
</template>
