<script setup lang="ts">
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/vue/drawer";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuTrigger,
} from "@ui-sdk/vue/menu";
import { createTooltipController, Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/vue/tooltip";

const route = useRoute();
const appConfig = useAppConfig();
const colorMode = useColorMode();
const { isEnabled: isAssistantEnabled, toggle: toggleAssistant } = useAssistant();
const { isOpen: isSidebarOpen, toggle: toggleSidebar } = useSidebar();

const mobileOpen = ref(false);
watch(() => route.fullPath, () => (mobileOpen.value = false));

defineShortcuts({ meta_b: () => toggleSidebar() });

const repo = computed(() => appConfig.repo as { url: string; label: string });
const services = computed(() => appConfig.toc?.bottom?.links || []);
const isDark = computed(() => colorMode.value === "dark");

const tooltip = createTooltipController<string>();
const HintContent = TooltipContent<string>;

const iconButton =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-elevated hover:text-highlighted cursor-pointer focus-visible:outline-2 focus-visible:outline-primary data-open:bg-elevated";
const menuItem =
  "flex cursor-pointer items-center justify-between gap-2 rounded px-2.5 py-1.5 text-sm text-default outline-none data-highlighted:bg-elevated data-highlighted:text-highlighted";
</script>

<template>
  <header
    class="sticky top-0 z-50 h-(--ui-header-height) border-b border-default bg-default/90 backdrop-blur-md"
  >
    <div class="flex h-full items-center justify-between gap-2 px-3 sm:px-5">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <Drawer v-model:open="mobileOpen" side="left" prevent-edge-swipe>
          <DrawerTrigger :class="[iconButton, 'sm:hidden -ms-1']" aria-label="Открыть навигацию">
            <UIcon name="i-lucide-menu" class="size-4" aria-hidden="true" />
          </DrawerTrigger>
          <DrawerBackdrop class="bg-black/30" />
          <DrawerContent class="h-full w-[min(20rem,85vw)] border-e border-default bg-default">
            <div class="flex items-center justify-between border-b border-default px-3 py-2">
              <DrawerTitle class="text-sm text-highlighted">Навигация</DrawerTitle>
              <DrawerClose :class="iconButton" aria-label="Закрыть навигацию">
                <UIcon name="i-lucide-x" class="size-4" aria-hidden="true" />
              </DrawerClose>
            </div>
            <div class="h-[calc(100%-2.75rem)]">
              <AppSidebar />
            </div>
          </DrawerContent>
        </Drawer>

        <TooltipTrigger
          :controller="tooltip"
          payload="Навигация (⌘B)"
          :aria-label="isSidebarOpen ? 'Скрыть навигацию' : 'Показать навигацию'"
          :aria-pressed="isSidebarOpen"
          :class="[iconButton, 'hidden sm:inline-flex']"
          @click="toggleSidebar"
        >
          <UIcon
            :name="isSidebarOpen ? 'i-lucide-panel-left-close' : 'i-lucide-panel-left-open'"
            class="size-4"
            aria-hidden="true"
          />
        </TooltipTrigger>

        <NuxtLink
          to="/"
          class="flex min-w-0 items-center gap-2 rounded-md px-1 text-sm text-highlighted focus-visible:outline-2 focus-visible:outline-primary"
          :aria-label="`${appConfig.header?.title}: главная`"
        >
          <Logo class="min-w-0" />
        </NuxtLink>
      </div>

      <div class="flex shrink-0 items-center gap-1">
        <AppCommand />

        <TooltipTrigger
          v-if="isAssistantEnabled"
          :controller="tooltip"
          payload="Ассистент (⌘I)"
          aria-label="Спросить ассистента"
          :class="iconButton"
          @click="toggleAssistant"
        >
          <UIcon name="i-lucide-message-circle" class="size-4" aria-hidden="true" />
        </TooltipTrigger>

        <Menu v-if="services.length">
          <MenuTrigger :class="iconButton" aria-label="Сервисы компании">
            <UIcon name="i-lucide-grid-2x2" class="size-4" aria-hidden="true" />
          </MenuTrigger>
          <MenuContent
            side="bottom"
            align="end"
            :side-offset="6"
            class="z-50 w-64 rounded-lg border border-default bg-default p-1.5 shadow-sm focus:outline-none"
          >
            <MenuGroup>
              <MenuGroupLabel class="px-2.5 py-1 text-[11px] text-muted">Сервисы</MenuGroupLabel>
              <MenuItem v-for="service in services" :key="service.to" :value="service.to" :class="menuItem">
                <template #render="{ props }">
                  <a v-bind="props" :href="service.to" target="_blank" rel="noopener noreferrer">
                    <span>{{ service.label }}</span>
                    <UIcon name="i-lucide-arrow-up-right" class="size-3.5 text-dimmed" aria-hidden="true" />
                  </a>
                </template>
              </MenuItem>
            </MenuGroup>
            <MenuGroup class="mt-1 border-t border-default pt-1">
              <MenuItem value="repo" :class="menuItem">
                <template #render="{ props }">
                  <a v-bind="props" :href="repo.url" target="_blank" rel="noopener noreferrer">
                    <span>Исходники базы в {{ repo.label }}</span>
                    <UIcon name="i-lucide-arrow-up-right" class="size-3.5 text-dimmed" aria-hidden="true" />
                  </a>
                </template>
              </MenuItem>
            </MenuGroup>
          </MenuContent>
        </Menu>

        <ClientOnly>
          <TooltipTrigger
            :controller="tooltip"
            :payload="isDark ? 'Светлая тема' : 'Тёмная тема'"
            :aria-label="isDark ? 'Включить светлую тему' : 'Включить тёмную тему'"
            :class="iconButton"
            @click="colorMode.preference = isDark ? 'light' : 'dark'"
          >
            <UIcon :name="isDark ? 'i-lucide-sun' : 'i-lucide-moon'" class="size-4" aria-hidden="true" />
          </TooltipTrigger>
        </ClientOnly>

        <Tooltip :controller="tooltip">
          <HintContent
            v-slot="{ state }"
            side="bottom"
            :side-offset="6"
            class="z-[70] rounded-md bg-inverted px-2 py-1 text-xs text-inverted"
          >
            {{ state.payload }}
          </HintContent>
        </Tooltip>
      </div>
    </div>
  </header>
</template>
