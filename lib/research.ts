import type { ResearchItem } from '~/types/research-item'

export const RESEARCH_TYPES = ['Digest', 'Research', 'Talk', 'Case', 'News'] as const

/** «ДД.ММ.ГГГГ» → sortable «ГГГГММДД»; anything else sorts last. */
export function publishedKey(value: string) {
  const m = /^(\d\d)\.(\d\d)\.(\d{4})$/.exec(value?.trim() ?? '')
  return m ? `${m[3]}${m[2]}${m[1]}` : ''
}

export function byPublishedDesc(a: ResearchItem, b: ResearchItem) {
  return publishedKey(b.published).localeCompare(publishedKey(a.published)) || a.title.localeCompare(b.title, 'ru')
}
