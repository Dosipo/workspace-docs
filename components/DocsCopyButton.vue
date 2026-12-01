<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import { Button } from '@ui-sdk/vue/button'

const props = defineProps<{
  path: string
  title?: string
}>()

const { copy } = useClipboard()
const copied = ref(false)
const loading = ref(false)
const toast = useToast()

let timer: ReturnType<typeof setTimeout> | null = null

async function handleCopy() {
  if (loading.value) return
  loading.value = true

  try {
    // 1. Audit trail record
    await $fetch('/api/audit/copy', {
      method: 'POST',
      body: {
        path: props.path,
        title: props.title
      }
    })

    // 2. Fetch raw markdown content (protected by server auth middleware)
    const rawUrl = `/raw${props.path.endsWith('/') ? props.path.slice(0, -1) : props.path}.md`
    const markdown = await $fetch<string>(rawUrl)

    // 3. Write to clipboard
    await copy(markdown)

    copied.value = true
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      copied.value = false
    }, 2000)

    toast.add({
      title: 'Markdown скопирован',
      description: 'Текст страницы сохранен в буфер обмена',
      icon: 'i-lucide-check',
      color: 'neutral'
    })
  } catch (err: any) {
    console.error('Failed to copy markdown:', err)
    toast.add({
      title: 'Не удалось скопировать',
      description: err?.data?.statusMessage || 'Доступ ограничен политикой безопасности',
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <Button
    class="inline-flex items-center gap-1.5 rounded-md bg-elevated/60 px-2.5 py-1.5 text-xs text-muted hover:bg-elevated hover:text-highlighted transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary data-pending:opacity-60"
    @click="handleCopy"
  >
    <UIcon :name="copied ? 'i-lucide-check' : 'i-lucide-copy'" class="size-3.5" aria-hidden="true" />
    {{ copied ? 'Скопировано' : 'Копировать Markdown' }}
  </Button>
</template>
