import type { H3Event } from 'h3'

export interface BacklinkItem {
  path: string
  title: string
  description?: string
}

let graphCache: {
  timestamp: number
  incoming: Map<string, BacklinkItem[]>
} | null = null

const CACHE_TTL_MS = 5 * 1000 // 5 seconds in dev

/**
 * Build an inverted index of links across all markdown content
 */
export async function getBacklinksIndex(event: H3Event): Promise<Map<string, BacklinkItem[]>> {
  const now = Date.now()
  if (graphCache && now - graphCache.timestamp < CACHE_TTL_MS) {
    return graphCache.incoming
  }

  const incoming = new Map<string, BacklinkItem[]>()

  try {
    const pages = await queryCollection(event, 'docs').select('title', 'description', 'path', 'stem').all()

    for (const page of pages) {
      const fromPath = page.path
      const fromTitle = page.title || fromPath

      // Fetch page to extract internal links from its AST body and meta
      const fullPage = await queryCollection(event, 'docs').path(fromPath).first()
      const content = fullPage ? JSON.stringify(fullPage.body || fullPage) : ''

      // Regex matches internal path links
      const linkRegex = /(?:https?:\/\/[^\/"]+)?(\/[a-zA-Z0-9_\-\/]+)/g
      let match: RegExpExecArray | null

      const targets = new Set<string>()

      while ((match = linkRegex.exec(content)) !== null) {
        const rawTarget = match[1] || match[2]
        if (!rawTarget || rawTarget === fromPath) continue
        const cleanTarget = rawTarget.replace(/#.*$/, '').replace(/\/$/, '')
        if (cleanTarget) {
          targets.add(cleanTarget)
        }
      }

      for (const target of targets) {
        if (!incoming.has(target)) {
          incoming.set(target, [])
        }
        const list = incoming.get(target)!
        if (!list.some(item => item.path === fromPath)) {
          list.push({
            path: fromPath,
            title: fromTitle,
            description: page.description
          })
        }
      }
    }

    graphCache = {
      timestamp: now,
      incoming
    }
  } catch (err) {
    console.error('Error building backlinks index:', err)
  }

  return incoming
}

/**
 * Return backlinks for a specific path, filtered by user permissions
 */
export async function getAuthorizedBacklinks(
  event: H3Event,
  targetPath: string,
  userGroups: string[]
): Promise<BacklinkItem[]> {
  const index = await getBacklinksIndex(event)
  const normalized = targetPath.replace(/\/$/, '')
  const rawList = index.get(normalized) || []

  // Security check: only return documents caller is permitted to read
  return rawList.filter(item => isPathAuthorized(item.path, userGroups))
}
