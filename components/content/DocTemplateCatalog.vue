<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import type { TemplateCard } from '~/types/template-card'

const { copy } = useClipboard()
const toast = useToast()

const { data: allDocs, status: fetchStatus } = await useAsyncData('templates-catalog-data', async () => {
  try {
    const docs = await queryCollection('docs').all()
    return docs || []
  } catch (err) {
    console.error('Failed to load templates:', err)
    return []
  }
})

// Filter documents that are templates
const templates = computed(() => {
  const docs = allDocs.value || []
  return docs
    .filter((doc: any) => {
      const meta = doc.meta || {}
      return meta.type === 'Template' || doc.type === 'Template' || Boolean(meta.template) || Boolean(doc.template)
    })
    .map((doc: any): TemplateCard => {
      const meta = doc.meta || {}
      const t = meta.template || doc.template || {}
      return {
        path: doc.path,
        title: doc.title,
        description: t.purpose || meta.purpose || doc.description || '',
        code: t.code || meta.code || '',
        version: t.version || meta.version || '1.0',
        status: t.status || doc.status || meta.status || 'active',
        category: t.category || meta.category || 'Общие',
        effectiveFrom: t.effective_from || meta.effective_from || meta.created || '',
        reviewBefore: t.review_before || meta.review_before || doc.review_before || '',
        historyCount: Array.isArray(t.history) ? t.history.length : (Array.isArray(meta.history) ? meta.history.length : 1),
        downloadUrl: t.download_url || meta.download_url || '',
        formats: Array.isArray(t.formats) ? t.formats : (t.download_url ? ['docx', 'md'] : ['md'])
      }
    })
})

async function copyPath(path: string) {
  const rawUrl = `/raw${path.endsWith('/') ? path.slice(0, -1) : path}.md`
  try {
    const text = await $fetch<string>(rawUrl)
    await copy(text)
    toast.add({
      title: 'Шаблон скопирован',
      description: 'Текст шаблона скопирован в буфер обмена',
      icon: 'i-lucide-check',
      color: 'neutral'
    })
  } catch (err) {
    toast.add({
      title: 'Ошибка',
      description: 'Не удалось загрузить шаблон',
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  }
}
</script>

<template>
  <DocTemplateCatalogView :templates="templates" @copy="copyPath" />
</template>
