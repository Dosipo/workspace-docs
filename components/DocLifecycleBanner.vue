<script setup lang="ts">
const props = defineProps<{
  page: Record<string, any>
}>()

const status = computed(() => props.page?.status || 'active')
const reviewBefore = computed(() => props.page?.review_before as string | undefined)
const supersededBy = computed(() => props.page?.superseded_by as string | undefined)

const isExpired = computed(() => {
  if (!reviewBefore.value) return false
  const target = new Date(reviewBefore.value)
  return !isNaN(target.getTime()) && target.getTime() < Date.now()
})

const isTemplate = computed(() => {
  return props.page?.meta?.type === 'Template' || props.page?.type === 'Template' || Boolean(props.page?.meta?.template) || Boolean(props.page?.template)
})

const showBanner = computed(() => {
  if (isTemplate.value) return false
  return status.value === 'deprecated' || status.value === 'draft' || isExpired.value
})
</script>

<template>
  <div
    v-if="showBanner"
    class="mb-6 rounded-lg border p-3.5 text-xs transition-all"
    :class="[
      status === 'deprecated'
        ? 'border-error/40 bg-error/5 text-error-highlighted'
        : status === 'draft'
          ? 'border-warning/40 bg-warning/5 text-warning-highlighted'
          : 'border-muted bg-muted/20 text-muted'
    ]"
  >
    <div class="flex items-start gap-2.5">
      <UIcon
        :name="status === 'deprecated' ? 'i-lucide-alert-octagon' : status === 'draft' ? 'i-lucide-file-clock' : 'i-lucide-calendar-clock'"
        class="size-4 shrink-0 mt-0.5 text-muted"
      />
      <div class="space-y-1 min-w-0 flex-1">
        <div class="font-medium">
          <template v-if="status === 'deprecated'">
            Документ перенесен в архив и больше не является действующим стандартом
          </template>
          <template v-else-if="status === 'draft'">
            Черновик документа, материал находится на стадии согласования
          </template>
          <template v-else-if="isExpired">
            Истек запланированный срок пересмотра документа (до {{ reviewBefore }})
          </template>
        </div>

        <p v-if="supersededBy" class="text-xs text-muted">
          Действующая редакция документа:
          <NuxtLink :to="supersededBy" class="underline underline-offset-2 hover:text-highlighted">
            {{ supersededBy }}
          </NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>
