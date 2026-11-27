<script setup lang="ts">
// Top-level areas of the knowledge base (Stripe-style header tabs).
const props = defineProps<{
  vertical?: boolean
}>()

const { spaces, current } = useSpaces()
const navRef = ref<HTMLElement | null>(null)

// When horizontal tabs overflow, convert vertical mouse wheel into horizontal scroll
function handleWheel(e: WheelEvent) {
  if (props.vertical || !navRef.value) return
  if (e.deltaY !== 0 && !e.deltaX) {
    navRef.value.scrollLeft += e.deltaY
    e.preventDefault()
  }
}

// Keep active tab visible when switching spaces
function scrollActiveIntoView() {
  if (props.vertical || !navRef.value) return
  const activeEl = navRef.value.querySelector<HTMLElement>('[aria-current="page"]')
  if (activeEl) {
    activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
  }
}

watch(() => current.value?.id, () => {
  nextTick(scrollActiveIntoView)
})

onMounted(() => {
  nextTick(scrollActiveIntoView)
})
</script>

<template>
  <nav
    ref="navRef"
    aria-label="Области базы знаний"
    :class="vertical ? 'flex flex-col gap-1' : 'space-tabs flex h-full items-stretch gap-0.5 sm:gap-1 overflow-x-auto scroll-smooth scrollbar-none'"
    @wheel="handleWheel"
  >
    <NuxtLink
      v-for="space in spaces"
      :key="space.id"
      :to="space.to"
      :aria-current="space.id === current?.id ? 'page' : undefined"
      class="text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors shrink-0"
      :class="[
        vertical
          ? [
              'rounded-md px-3 py-2 text-sm',
              space.id === current?.id
                ? 'bg-elevated font-semibold text-highlighted'
                : 'text-muted hover:bg-muted/50 hover:text-highlighted'
            ]
          : [
              'inline-flex items-center px-2 sm:px-2.5 border-b-2',
              space.id === current?.id
                ? 'border-primary text-highlighted font-semibold -mb-px'
                : 'border-transparent text-muted hover:border-default hover:text-highlighted'
            ]
      ]"
    >
      {{ space.label }}
    </NuxtLink>
  </nav>
</template>

<style scoped>
.space-tabs {
  scrollbar-width: none;
}
.space-tabs::-webkit-scrollbar {
  display: none;
}
</style>
