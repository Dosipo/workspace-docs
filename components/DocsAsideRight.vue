<script setup lang="ts">
// AREA-145: override of Docus DocsAsideRight (docus@5.15.0, layer/app/components/docs/DocsAsideRight.vue).
// Dedicated right panel Table of Contents navigation («На этой странице»).
// Typography and spacing live in app.config.ts → ui.contentToc.slots.

const props = defineProps<{
  page?: Record<string, any> | null;
}>();

const links = computed(() => props.page?.body?.toc?.links || []);

const appConfig = useAppConfig();
const { t } = useDocusI18n();
const contentTocVariants = useUIConfig("contentToc");
</script>

<template>
  <div v-if="links.length">
    <UContentToc
      :highlight="contentTocVariants.highlight ?? true"
      :highlight-color="contentTocVariants.highlightColor"
      :highlight-variant="contentTocVariants.highlightVariant ?? 'circuit'"
      :color="contentTocVariants.color"
      :title="appConfig.toc?.title || t('docs.toc')"
      :links="links"
    >
      <template #leading>
        <UIcon
          name="i-lucide-list"
          class="size-4 shrink-0 text-muted"
          aria-hidden="true"
        />
      </template>
    </UContentToc>
  </div>
</template>
