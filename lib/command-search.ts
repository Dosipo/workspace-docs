export interface SearchSection {
  id: string
  title: string
  titles: string[]
  content: string
}

export interface SearchPage {
  path: string
  title: string
  description?: string
}

export interface SearchSpace {
  id: string
  label: string
  description: string
  status: 'active' | 'soon'
  to: string
}

export interface CommandEntry {
  value: string
  label: string
  hint?: string
  to?: string
}

const normalize = (text: string) => text.toLowerCase().replaceAll('ё', 'е')

function score(query: string, text: string | undefined, weight: number): number {
  if (!text) return 0
  const haystack = normalize(text)
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (!words.length || !words.every(word => haystack.includes(word))) return 0
  return haystack.startsWith(words[0]!) ? weight * 2 : weight
}

function snippet(content: string, query: string, size = 90): string {
  const word = normalize(query).split(/\s+/).find(Boolean) ?? ''
  const at = normalize(content).indexOf(word)
  if (at < 0) return content.slice(0, size)
  const start = Math.max(0, at - 30)
  return `${start > 0 ? '…' : ''}${content.slice(start, start + size).trim()}…`
}

export function searchPages(query: string, pages: SearchPage[], limit = 8): CommandEntry[] {
  return pages
    .map(page => ({
      page,
      rank: score(query, page.title, 10) + score(query, page.description, 3),
    }))
    .filter(entry => entry.rank > 0)
    .sort((a, b) => b.rank - a.rank)
    .slice(0, limit)
    .map(({ page }) => ({
      value: `page:${page.path}`,
      label: page.title,
      hint: page.description,
      to: page.path,
    }))
}

// Headings and text inside pages; pages already found by title are skipped.
export function searchSections(
  query: string,
  sections: SearchSection[],
  exclude: Set<string>,
  limit = 8,
): CommandEntry[] {
  const results: CommandEntry[] = []
  for (const section of sections) {
    if (!section.id.includes('#')) continue
    const path = section.id.split('#')[0]!
    if (exclude.has(path)) continue
    const rank = score(query, section.title, 5) || score(query, section.content, 1)
    if (!rank) continue
    results.push({
      value: `section:${section.id}`,
      label: [...section.titles, section.title].filter(Boolean).join(' › '),
      hint: snippet(section.content, query),
      to: section.id,
    })
    if (results.length >= limit) break
  }
  return results
}

export function searchSpaces(query: string, spaces: SearchSpace[]): CommandEntry[] {
  const list = query.trim()
    ? spaces.filter(space => score(query, space.label, 1) || score(query, space.description, 1))
    : spaces
  return list.map(space => ({
    value: `space:${space.id}`,
    label: space.label,
    hint: space.status === 'soon' ? 'скоро' : undefined,
    to: space.to,
  }))
}
