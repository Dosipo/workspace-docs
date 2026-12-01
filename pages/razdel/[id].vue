<script setup lang="ts">
import type { Space } from "~/lib/spaces";

definePageMeta({ layout: "docs" });

const route = useRoute();
const appConfig = useAppConfig();

const space = computed(() =>
  ((appConfig.spaces as Space[]) || []).find((s) => s.id === route.params.id),
);

if (!space.value) {
  throw createError({ statusCode: 404, statusMessage: "Раздел не найден", fatal: true });
}

if (space.value.status === "active") {
  await navigateTo(space.value.to, { redirectCode: 301 });
}

const { data: related } = await useAsyncData(`razdel-related-${route.params.id}`, async () => {
  const paths = space.value?.related || [];
  if (!paths.length) return [];
  const pages = await Promise.all(
    paths.map((path) =>
      queryCollection("docs").path(path).select("path", "title", "description").first(),
    ),
  );
  return pages.filter(Boolean);
});

useSeo({
  title: space.value.label,
  description: space.value.description,
  type: "website",
});
</script>

<template>
  <div
    v-if="space"
    class="w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-16"
  >
    <div class="mx-auto max-w-3xl">
      <p class="text-xs text-muted">{{ space.cluster }}</p>
      <h1 class="mt-1 text-xl sm:text-2xl font-medium tracking-tight text-highlighted">
        {{ space.label }}
      </h1>
      <p class="mt-1.5 text-sm text-muted leading-relaxed">{{ space.description }}</p>

      <div class="mt-6 rounded-lg border border-default bg-muted/30 p-4 text-sm">
        <p class="text-highlighted">Раздел готовится, материалов в нём пока нет.</p>
        <dl class="mt-3 grid gap-2 text-xs sm:grid-cols-[9rem_1fr]">
          <dt class="text-muted">Кто отвечает</dt>
          <dd class="text-default">Владелец раздела не назначен</dd>
          <dt class="text-muted">Как дополнить</dt>
          <dd class="text-default">
            Пришлите документы или ссылки, контакты на странице
            <NuxtLink
              to="/komanda/obrashchenie"
              class="underline underline-offset-4 decoration-accented hover:decoration-current"
            >«Куда обратиться»</NuxtLink>
          </dd>
        </dl>
      </div>

      <section v-if="related?.length" class="mt-8">
        <h2 class="text-xs font-medium text-muted">Уже есть в базе</h2>
        <ul class="mt-2 grid gap-2 sm:grid-cols-2">
          <li v-for="page in related" :key="page!.path">
            <NuxtLink
              :to="page!.path"
              class="block h-full rounded-lg border border-default p-3 hover:bg-elevated/60 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span class="block text-sm text-highlighted">{{ page!.title }}</span>
              <span v-if="page!.description" class="mt-1 block text-xs text-muted line-clamp-2">
                {{ page!.description }}
              </span>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
