import { defineEventHandler } from 'h3'
import { promises as fs } from 'node:fs'
import { resolve } from 'node:path'
import { DEFAULT_SPACES_POLICY } from '../../utils/auth'
import { getBacklinksIndex } from '../../utils/graph'

export default defineEventHandler(async (event) => {
  const allDocs = await queryCollection(event, 'docs').all()
  const backlinksIndex = await getBacklinksIndex(event)

  // 1. Documents by Space
  const bySpace: Record<string, number> = {}
  for (const space of DEFAULT_SPACES_POLICY) {
    bySpace[space.id] = 0
  }
  bySpace['other'] = 0

  for (const doc of allDocs) {
    let matched = false
    for (const space of DEFAULT_SPACES_POLICY) {
      if (space.paths.some(p => doc.path === p || doc.path.startsWith(`${p}/`))) {
        bySpace[space.id] = (bySpace[space.id] || 0) + 1
        matched = true
        break
      }
    }
    if (!matched) {
      bySpace['other'] = (bySpace['other'] || 0) + 1
    }
  }

  // 2. Lifecycle status breakdown
  const now = Date.now()
  const lifecycle = {
    active: 0,
    draft: 0,
    deprecated: 0,
    expired: 0,
  }

  let okfAuthorsCount = 0
  let okfTagsCount = 0
  let okfSourcesCount = 0
  let totalWords = 0

  for (const doc of allDocs) {
    const meta = (doc as any).meta || {}
    const status = meta.status || (doc as any).status || 'active'
    const reviewBefore = meta.review_before || (doc as any).review_before

    if (status === 'deprecated') {
      lifecycle.deprecated++
    } else if (status === 'draft') {
      lifecycle.draft++
    } else if (reviewBefore && new Date(reviewBefore).getTime() < now) {
      lifecycle.expired++
    } else {
      lifecycle.active++
    }

    if (meta.author || (doc as any).author || (doc as any).created) okfAuthorsCount++
    if (meta.tags || (doc as any).tags) okfTagsCount++
    if (meta.sources || (doc as any).sources) okfSourcesCount++

    // Estimate word count from text/body AST
    const bodyText = JSON.stringify((doc as any).body || '')
    const words = bodyText.split(/[\s,.\-_"':{}]+/).filter(w => w.length > 2).length
    totalWords += Math.round(words * 0.4) // adjust for JSON structure overhead
  }

  // 3. Knowledge Graph Metrics
  let totalLinks = 0
  const referenceCounts: Array<{ path: string; count: number }> = []

  for (const [targetPath, links] of backlinksIndex.entries()) {
    totalLinks += links.length
    referenceCounts.push({ path: targetPath, count: links.length })
  }

  referenceCounts.sort((a, b) => b.count - a.count)
  const topReferenced = referenceCounts.slice(0, 5)

  // Pages with 0 incoming links (orphans)
  const orphans = allDocs
    .filter(doc => !backlinksIndex.has(doc.path) || (backlinksIndex.get(doc.path)?.length || 0) === 0)
    .map(doc => ({ path: doc.path, title: doc.title || doc.path }))
    .slice(0, 10)

  // 4. Audit trail quick stats
  const auditSummary: Record<string, number> = {
    totalEvents: 0,
    copy_markdown: 0,
    raw_export: 0,
    access_denied: 0,
    assistant_query: 0
  }

  try {
    const auditFile = resolve(process.cwd(), '.audit/audit-trail.jsonl')
    const content = await fs.readFile(auditFile, 'utf-8')
    const lines = content.trim().split('\n').filter(Boolean)
    auditSummary.totalEvents = lines.length

    for (const line of lines) {
      try {
        const item = JSON.parse(line)
        const act = item.action as string
        if (act && auditSummary[act] !== undefined) {
          auditSummary[act]++
        }
      } catch {}
    }
  } catch {}

  const totalDocs = allDocs.length

  return {
    timestamp: new Date().toISOString(),
    documents: {
      total: totalDocs,
      bySpace,
      lifecycle,
    },
    knowledgeGraph: {
      totalLinks,
      topReferenced,
      orphanPagesCount: orphans.length,
      orphanPagesSample: orphans
    },
    okfCompliance: {
      authorsCoveragePct: Math.round((okfAuthorsCount / (totalDocs || 1)) * 100),
      tagsCoveragePct: Math.round((okfTagsCount / (totalDocs || 1)) * 100),
      sourcesCoveragePct: Math.round((okfSourcesCount / (totalDocs || 1)) * 100),
    },
    metrics: {
      estimatedWords: totalWords,
      estimatedTokens: Math.round(totalWords * 1.3),
      averageWordsPerPage: Math.round(totalWords / (totalDocs || 1)),
    },
    audit: auditSummary
  }
})
