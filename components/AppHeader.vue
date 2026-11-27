<script setup lang="ts">
import { useSpaces } from "~/composables/useSpaces";
import { useSidebar } from "~/composables/useSidebar";

const route = useRoute();
const appConfig = useAppConfig();
const { isEnabled: isAssistantEnabled, toggle: toggleAssistant } =
  useAssistant();
const { spaces } = useSpaces();
const { isOpen: isSidebarOpen, toggle: toggleSidebar } = useSidebar();

const openMobileMenu = ref(false);
watch(
  () => route.fullPath,
  () => {
    openMobileMenu.value = false;
  },
);

defineShortcuts({
  meta_b: () => toggleSidebar(),
});

const githubUrl = computed(
  () =>
    appConfig.github?.url ||
    (appConfig.docus?.github
      ? `https://github.com/${appConfig.docus.github.owner}/${appConfig.docus.github.repo}`
      : null),
);
const services = computed(() => appConfig.toc?.bottom?.links || []);
const servicesTitle = computed(() => appConfig.toc?.bottom?.title || "Сервисы");
</script>

<template>
  <header
    class="sticky top-0 z-50 h-(--ui-header-height) border-b border-default bg-default/90 backdrop-blur-md"
  >
    <div class="flex h-full items-center justify-between gap-2 px-3 sm:px-5">
      <!-- Left: Sidebar toggle, Logo & Space Switcher -->
      <div class="flex h-full items-center gap-2 sm:gap-3 min-w-0 flex-1">
        <!-- Desktop Sidebar Toggle -->
        <UButton
          :icon="
            isSidebarOpen
              ? 'i-lucide-panel-left-close'
              : 'i-lucide-panel-left-open'
          "
          color="neutral"
          variant="ghost"
          size="sm"
          :aria-label="
            isSidebarOpen
              ? 'Скрыть навигацию (⌘ B)'
              : 'Показать навигацию (⌘ B)'
          "
          class="hidden sm:inline-flex text-muted hover:text-highlighted cursor-pointer shrink-0"
          :ui="{ leadingIcon: 'size-4' }"
          @click="toggleSidebar"
        />

        <AppHeaderLeft class="shrink-0 flex items-center" />

        <div class="h-4 w-px bg-default shrink-0" />

        <AppSpaceSwitcher />
      </div>

      <!-- Right: Search, AI Assistant, GitHub, Theme, Mobile toggle -->
      <div class="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <UContentSearchButton
          label="Поиск..."
          color="neutral"
          variant="outline"
          size="sm"
          class="hidden md:inline-flex w-28 md:w-36 lg:w-48"
          :ui="{
            leadingIcon: 'size-3.5 text-muted',
            label: 'text-xs text-muted',
          }"
        />
        <UContentSearchButton
          color="neutral"
          variant="ghost"
          size="sm"
          class="md:hidden"
          :ui="{ leadingIcon: 'size-4 text-muted' }"
        />

        <UButton
          v-if="githubUrl"
          :to="githubUrl"
          target="_blank"
          rel="noopener noreferrer"
          icon="i-lucide-github"
          color="neutral"
          variant="ghost"
          size="sm"
          aria-label="GitHub репозиторий"
          class="hidden md:inline-flex text-muted hover:text-highlighted"
          :ui="{ leadingIcon: 'size-4' }"
        />

        <!-- Corporate Services Popover (App Launcher) -->
        <UPopover
          v-if="services.length"
          :content="{ side: 'bottom', align: 'end', sideOffset: 8 }"
        >
          <UButton
            icon="i-lucide-grid-2x2"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Сервисы"
            title="Сервисы"
            class="text-muted hover:text-highlighted cursor-pointer"
            :ui="{ leadingIcon: 'size-4' }"
          />

          <template #content>
            <div class="w-64 p-1.5 flex flex-col gap-0.5">
              <div class="px-2 py-1 text-xs font-medium text-muted">
                {{ servicesTitle }}
              </div>
              <UButton
                v-for="service in services"
                :key="service.to"
                :label="service.label"
                :icon="service.icon"
                :to="service.to"
                target="_blank"
                rel="noopener noreferrer"
                trailing-icon="i-lucide-arrow-up-right"
                color="neutral"
                variant="ghost"
                size="xs"
                class="justify-between text-xs text-muted hover:text-highlighted py-1.5 h-auto text-left"
                :ui="{
                  leadingIcon: 'size-3.5 shrink-0 text-muted',
                  trailingIcon: 'size-3 text-dimmed shrink-0',
                  label: 'whitespace-normal text-left leading-snug font-normal',
                }"
              />
            </div>
          </template>
        </UPopover>

        <div class="hidden h-4 w-px bg-default md:block" />

        <ClientOnly>
          <UColorModeButton color="neutral" variant="ghost" size="sm" />
        </ClientOnly>

        <!-- Mobile burger toggle (< 640px) -->
        <USlideover
          v-model:open="openMobileMenu"
          side="left"
          title="Навигация"
          :ui="{ content: 'max-w-80' }"
        >
          <UButton
            icon="i-lucide-menu"
            color="neutral"
            variant="ghost"
            aria-label="Открыть меню"
            class="sm:hidden -me-1"
          />

          <template #body>
            <AppSidebar />
          </template>
        </USlideover>
      </div>
    </div>
  </header>
</template>
