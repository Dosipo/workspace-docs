<script setup lang="ts">
const props = defineProps<{ heading?: string; description?: string }>();

const { open: openPalette } = useCommandPalette();
const appConfig = useAppConfig();

const tasks = [
  { label: "Получить доступ к ИИ-платформе", to: "/instrumenty/ii-platforma/registraciya" },
  { label: "Выбрать модель под задачу", to: "/instrumenty/ii-platforma/vybor-modeli" },
  { label: "Подключить Claude Code в VSCode", to: "/instrumenty/vayb-koding/vscode/claude-code" },
  { label: "Пройти гейт проекта ГОК", to: "/proekty-dobychi/gok-standart" },
  { label: "Найти ГОСТ или СП для изысканий", to: "/normativy" },
  { label: "Взять шаблон документа", to: "/spravochnik/shablony" },
];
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

  </div>
</template>
