<script setup lang="ts">
import { kebabCase } from "scule";
import type { ContentNavigationItem, Collections } from "@nuxt/content";
import { findPageHeadline } from "@nuxt/content/utils";

definePageMeta({
  layout: "docs",
});

const route = useRoute();
const { locale, isEnabled } = useDocusI18n();
const { isOpen: isAssistantOpen } = useAssistant();
const { isOpen: isSidebarOpen } = useSidebar();
const appConfig = useAppConfig();
const navigation = inject<Ref<ContentNavigationItem[]>>("navigation");
const { canAccessPath, isAuthenticated } = useUser();

const collectionName = computed(() =>
  isEnabled.value ? `docs_${getLocaleKey(locale.value)}` : "docs",
);

const [{ data: page }, { data: surround }] = await Promise.all([
  useAsyncData(
    kebabCase(route.path),
    () =>
      queryCollection(collectionName.value as keyof Collections)
        .path(route.path)
        .first() as Promise<Record<string, any>>,
  ),
  useAsyncData(`${kebabCase(route.path)}-surround`, () =>
    queryCollectionItemSurroundings(
      collectionName.value as keyof Collections,
      route.path,
      {
        fields: ["description"],
      },
    ),
  ),
]);

if (!page.value) {
  throw createError({
    statusCode: 404,
    statusMessage: "Страница не найдена",
    fatal: true,
  });
}

// Access policy validation
const isAllowed = computed(() => canAccessPath(route.path));
const hasToc = computed(() => Boolean(page.value?.body?.toc?.links?.length));

const title = page.value.seo?.title || page.value.title;
const description = page.value.seo?.description || page.value.description;

const headline = ref(findPageHeadline(navigation?.value, page.value?.path));
const breadcrumbs = computed(() =>
  findPageBreadcrumbs(navigation?.value, page.value?.path || ""),
);

useSeo({
  title,
  description,
  type: "article",
  modifiedAt: (page.value as Record<string, unknown>).modifiedAt as
    string | undefined,
  breadcrumbs,
});

watch(
  () => navigation?.value,
  () => {
    headline.value =
      findPageHeadline(navigation?.value, page.value?.path) || headline.value;
  },
);

defineOgImage("Docs", {
  headline: headline.value,
  title: formatOgTitle(title),
  description: formatOgDescription(title, description),
});

const github = computed(() => (appConfig.github ? appConfig.github : null));

const editLink = computed(() => {
  if (!github.value) return;
  return [
    github.value.url,
    "edit",
    github.value.branch,
    github.value.rootDir,
    "content",
    `${page.value?.stem}.${page.value?.extension}`,
  ]
    .filter(Boolean)
    .join("/");
});
</script>

<template>
  <!-- Restricted access placeholder -->
  <div
    v-if="!isAllowed"
    class="py-16 px-4 max-w-lg mx-auto text-center space-y-4"
  >
    <div
      class="size-12 rounded-full bg-muted/40 flex items-center justify-center mx-auto text-muted"
    >
      <UIcon name="i-lucide-shield-alert" class="size-6 text-muted" />
    </div>
    <h1 class="text-xl font-medium text-highlighted">
      Доступ к разделу ограничен
    </h1>
    <p class="text-sm text-muted leading-relaxed">
      Этот раздел защищен корпоративной политикой доступа. Для просмотра
      требуется учетная запись с соответствующими правами.
    </p>
    <div class="pt-2 flex items-center justify-center gap-3">
      <UButton
        v-if="!isAuthenticated"
        label="Войти через Keycloak"
        :to="`/api/auth/login?returnTo=${encodeURIComponent(route.fullPath)}`"
        color="neutral"
        variant="solid"
        size="sm"
      />
      <UButton
        label="На главную"
        to="/"
        color="neutral"
        variant="ghost"
        size="sm"
      />
    </div>
  </div>

  <!-- Authorized content page -->
  <div
    v-else-if="page"
    class="w-full min-h-[calc(100vh-var(--ui-header-height))] px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-16 transition-all duration-200"
  >
    <div
      class="mx-auto flex justify-center gap-8 xl:gap-12"
      :class="hasToc ? 'max-w-7xl' : 'max-w-4xl xl:max-w-5xl 2xl:max-w-6xl'"
    >
      <!-- Main Reading Column -->
      <article
        class="w-full min-w-0 flex-1"
        :class="hasToc ? 'max-w-3xl xl:max-w-4xl' : ''"
      >
        <UPageHeader
          :title="page.title"
          :description="page.description"
          :ui="{
            wrapper: 'mb-6 pb-4 border-b border-default/60',
            title:
              'text-xl sm:text-2xl font-medium tracking-tight text-highlighted',
            description: 'text-sm text-muted mt-1.5 leading-relaxed',
          }"
        >
          <template #links>
            <UButton
              v-for="(link, index) in page.links"
              :key="index"
              size="sm"
              v-bind="link"
            />
            <!-- Unified Page Actions Dropdown: Copy Markdown, Git Diff History & MCP -->
            <DocActionsDropdown :path="page.path" :title="page.title" />
          </template>
        </UPageHeader>

        <DocLifecycleBanner :page="page" />
        <DocTemplateBanner :page="page" />

        <UPageBody>
          <ContentRenderer v-if="page" :value="page" />

          <!-- Inverted Knowledge Graph: Backlinks -->
          <DocBacklinks :path="page.path" />

          <OkfMetadata :page="page" />

          <USeparator v-if="github">
            <div class="flex items-center gap-2 text-sm text-muted">
              <UButton
                variant="link"
                color="neutral"
                :to="editLink"
                target="_blank"
                icon="i-lucide-pen"
                :ui="{ leadingIcon: 'size-4' }"
              >
                Предложить правку
              </UButton>
              <template v-if="github?.url">
                <span>или</span>
                <UButton
                  variant="link"
                  color="neutral"
                  :to="`${github.url}/issues/new/choose`"
                  target="_blank"
                  icon="i-lucide-alert-circle"
                  :ui="{ leadingIcon: 'size-4' }"
                >
                  Сообщить о проблеме
                </UButton>
              </template>
            </div>
          </USeparator>

          <LazyUContentSurround :surround="surround" hydrate-on-visible />
        </UPageBody>
      </article>

      <!-- Right Aside: Table of Contents Navigation («На этой странице») -->
      <aside
        v-if="hasToc"
        class="hidden lg:block w-56 xl:w-64 shrink-0 sticky top-[calc(var(--ui-header-height)+2rem)] self-start max-h-[calc(100vh-var(--ui-header-height)-4rem)] overflow-y-auto"
      >
        <DocsAsideRight :page="page" />
      </aside>
    </div>
  </div>
</template>
