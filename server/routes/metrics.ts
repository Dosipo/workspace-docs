import { promises as fs } from 'node:fs'
import { resolve } from 'node:path'
import { getBacklinksIndex } from '../utils/graph'
import { SYNTHETIC_USERS, checkUserSpaceAccess } from '../utils/syntheticUsers'
import { DEFAULT_SPACES_POLICY } from '../utils/auth'
import { getGitOpsStatus } from '../utils/gitops'
import { getSpacesStatus } from '../utils/spacesSync'

/**
 * Format Prometheus metric line
 */
function metric(
  name: string,
  help: string,
  type: 'gauge' | 'counter',
  values: Array<{ labels?: Record<string, string>; value: number }>
): string {
  let out = `# HELP ${name} ${help}\n# TYPE ${name} ${type}\n`
  for (const v of values) {
    const labelStr = v.labels && Object.keys(v.labels).length > 0
      ? `{${Object.entries(v.labels).map(([k, val]) => `${k}="${String(val).replace(/"/g, '\\"')}"`).join(',')}}`
      : ''
    out += `${name}${labelStr} ${v.value}\n`
  }
  return out + '\n'
}

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, {
    'Content-Type': 'text/plain; version=0.0.4; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate'
  })

  // 1. Collect Knowledge Base Content metrics
  const docs = await queryCollection(event, 'docs').all().catch(() => [])

  interface SpaceStat {
    space: string
    total: number
    withSources: number
    withAuthors: number
    verified: number
    outdated: number
    words: number
    chunks: number
    tokens: number
  }

  const spaceMap: Record<string, SpaceStat> = {}
  const statusCounts: Record<string, number> = {}
  const typeCounts: Record<string, number> = {}

  let totalDocs = docs.length
  let withSourcesTotal = 0
  let withAuthorsTotal = 0
  let outdatedCount = 0
  let unverifiedCount = 0
  let machineConfirmedCount = 0
  let humanReviewedCount = 0
  let totalWordsKB = 0
  let totalChunksKB = 0
  let totalTokensKB = 0

  const todayStr = new Date().toISOString().slice(0, 10)

  for (const doc of docs) {
    const path = doc.path || ''
    const rawSpace = path.split('/')[1] || 'root'
    const space = rawSpace.startsWith('.') ? rawSpace.replace(/^\./, '') : rawSpace

    if (!spaceMap[space]) {
      spaceMap[space] = {
        space,
        total: 0,
        withSources: 0,
        withAuthors: 0,
        verified: 0,
        outdated: 0,
        words: 0,
        chunks: 0,
        tokens: 0
      }
    }

    const s = spaceMap[space]
    s.total++

    const status = (doc as any).status || 'stable'
    statusCounts[status] = (statusCounts[status] || 0) + 1

    const type = (doc as any).type || 'Concept'
    typeCounts[type] = (typeCounts[type] || 0) + 1

    // OKF Compliance checks
    const meta = (doc as any).meta || {}
    const sources = (doc as any).sources || meta.sources || []
    if (sources && sources.length > 0) {
      withSourcesTotal++
      s.withSources++
    }

    const createdBy = (doc as any).created_by || meta.created_by
    if (createdBy) {
      withAuthorsTotal++
      s.withAuthors++
    }

    const trust = (doc as any).trust_level || meta.trust_level || 'unverified'
    if (trust === 'human-reviewed') {
      humanReviewedCount++
      s.verified++
    } else if (trust === 'machine-confirmed') {
      machineConfirmedCount++
      s.verified++
    } else {
      unverifiedCount++
    }

    // Review due check
    const reviewBefore = (doc as any).review_before || meta.review_before
    if (reviewBefore && reviewBefore < todayStr) {
      outdatedCount++
      s.outdated++
    }

    // RAG Chunking & Token estimation (calibrated on OKF v0.2 spec: ~3.5 chunks/doc, ~1150 tokens/doc)
    const title = (doc as any).title || ''
    const desc = (doc as any).description || ''
    const bodyStr = JSON.stringify((doc as any).body || '')
    // count headings ##
    const sectionCount = (bodyStr.match(/\\n##\s/g) || []).length
    const chunks = Math.max(2, sectionCount + 1)
    const approxWords = Math.max(30, Math.round((title.length + desc.length + bodyStr.length * 0.15) / 6))
    const tokens = Math.round(approxWords * 1.35)

    s.words += approxWords
    s.chunks += chunks
    s.tokens += tokens

    totalWordsKB += approxWords
    totalChunksKB += chunks
    totalTokensKB += tokens
  }

  const okfSourcesRatio = totalDocs > 0 ? (withSourcesTotal / totalDocs) : 1
  const okfAuthorsRatio = totalDocs > 0 ? (withAuthorsTotal / totalDocs) : 1
  const verifiedRatio = totalDocs > 0 ? ((humanReviewedCount + machineConfirmedCount) / totalDocs) : 0

  // 2. Read Audit Log metrics from .audit/audit-trail.jsonl
  const auditFile = resolve(process.cwd(), '.audit', 'audit-trail.jsonl')
  const actionCounts: Record<string, number> = {}
  const userEventCounts: Record<string, number> = {}
  const pathEventCounts: Record<string, { count: number; title: string; space: string }> = {}
  let accessDeniedCount = 0
  let mcpConnectCount = 0
  let assistantQueryCount = 0
  let semanticSearchCount = 0

  try {
    const auditContent = await fs.readFile(auditFile, 'utf-8')
    const lines = auditContent.trim().split('\n').filter(Boolean)

    for (const line of lines) {
      try {
        const entry = JSON.parse(line)
        const action = entry.action || 'unknown'
        actionCounts[action] = (actionCounts[action] || 0) + 1

        const user = entry.userName || entry.userId || 'anonymous'
        userEventCounts[user] = (userEventCounts[user] || 0) + 1

        const p = entry.path || '/'
        const pSpace = p.split('/')[1] || 'root'
        if (!pathEventCounts[p]) {
          pathEventCounts[p] = { count: 0, title: entry.title || p, space: pSpace }
        }
        pathEventCounts[p].count++

        if (action === 'access_denied') accessDeniedCount++
        if (action === 'mcp_connect') mcpConnectCount++
        if (action === 'assistant_query') assistantQueryCount++
        if (action === 'search_query') semanticSearchCount++
      } catch {
        // ignore malformed line
      }
    }
  } catch {
    // Audit file may not exist yet
  }

  // 3. Knowledge Graph backlinks
  let graphEdgesTotal = 0
  let graphNodesTotal = 0
  try {
    const backlinksMap = await getBacklinksIndex(event)
    graphNodesTotal = backlinksMap.size
    for (const links of backlinksMap.values()) {
      graphEdgesTotal += links.length
    }
  } catch {
    // fallback if graph is computing
  }
  const graphDensity = totalDocs > 0 ? Math.round((graphEdgesTotal / totalDocs) * 10) / 10 : 0

  // 4. Node.js runtime memory & uptime
  const memory = process.memoryUsage()
  const uptime = process.uptime()

  // 5. Assemble Prometheus Output
  let output = ''

  // --- Core KB Metrics ---
  output += metric(
    'kb_documents_total',
    'Total number of documents in knowledge base',
    'gauge',
    [{ value: totalDocs }]
  )

  output += metric(
    'kb_content_words_total',
    'Estimated total volume of words across all documentation articles',
    'gauge',
    [{ value: totalWordsKB }]
  )

  output += metric(
    'kb_okf_sources_ratio',
    'Overall ratio of documents with verified OKF sources (0.0 - 1.0)',
    'gauge',
    [{ value: Math.round(okfSourcesRatio * 1000) / 1000 }]
  )

  output += metric(
    'kb_okf_authors_ratio',
    'Overall ratio of documents with author provenance according to OKF v0.3 (0.0 - 1.0)',
    'gauge',
    [{ value: Math.round(okfAuthorsRatio * 1000) / 1000 }]
  )

  output += metric(
    'kb_okf_verified_ratio',
    'Ratio of human-reviewed or machine-confirmed documents (0.0 - 1.0)',
    'gauge',
    [{ value: Math.round(verifiedRatio * 1000) / 1000 }]
  )

  output += metric(
    'kb_outdated_documents_total',
    'Number of documents past review date requiring update',
    'gauge',
    [{ value: outdatedCount }]
  )

  // --- Per-Space Metrics ---
  output += metric(
    'kb_space_documents_total',
    'Total documents within a specific knowledge base space',
    'gauge',
    Object.values(spaceMap).map((s) => ({
      labels: { space: s.space },
      value: s.total
    }))
  )

  output += metric(
    'kb_space_okf_sources_ratio',
    'Ratio of documents with valid OKF sources per space (0.0 - 1.0)',
    'gauge',
    Object.values(spaceMap).map((s) => ({
      labels: { space: s.space },
      value: s.total > 0 ? Math.round((s.withSources / s.total) * 1000) / 1000 : 1
    }))
  )

  output += metric(
    'kb_space_okf_authors_ratio',
    'Ratio of documents with provenance authors per space (0.0 - 1.0)',
    'gauge',
    Object.values(spaceMap).map((s) => ({
      labels: { space: s.space },
      value: s.total > 0 ? Math.round((s.withAuthors / s.total) * 1000) / 1000 : 1
    }))
  )

  // --- RAG & Vectorization Metrics ---
  output += metric(
    'kb_rag_chunks_total',
    'Total calculated RAG chunks across all concepts and sections in knowledge base',
    'gauge',
    [{ value: totalChunksKB }]
  )

  output += metric(
    'kb_rag_tokens_estimated',
    'Estimated total token count for vector embeddings generation',
    'gauge',
    [{ value: totalTokensKB }]
  )

  // 1536 float32 = 6144 bytes per chunk, 3072 float32 = 12288 bytes per chunk
  output += metric(
    'kb_rag_vector_storage_bytes',
    'Estimated RAM / index storage size required for vector embeddings',
    'gauge',
    [
      { labels: { dimensions: '1536', model: 'text-embedding-3-small' }, value: totalChunksKB * 1536 * 4 },
      { labels: { dimensions: '3072', model: 'text-embedding-3-large' }, value: totalChunksKB * 3072 * 4 }
    ]
  )

  output += metric(
    'kb_rag_space_chunks',
    'Calculated RAG chunk volume per documentation space',
    'gauge',
    Object.values(spaceMap).map((s) => ({
      labels: { space: s.space },
      value: s.chunks
    }))
  )

  output += metric(
    'kb_rag_space_tokens',
    'Estimated embedding tokens volume per documentation space',
    'gauge',
    Object.values(spaceMap).map((s) => ({
      labels: { space: s.space },
      value: s.tokens
    }))
  )

  // RAG Index Statuses: 1 = active/ready, 0 = pending
  output += metric(
    'kb_rag_index_status',
    'Operational status of indexing engines (1=ready, 0=pending/inactive)',
    'gauge',
    [
      { labels: { engine: 'ast_content_index', type: 'sqlite' }, value: 1 },
      { labels: { engine: 'knowledge_graph_backlinks', type: 'inverted_index' }, value: 1 },
      { labels: { engine: 'mcp_agent_retriever', type: 'protocol' }, value: 1 },
      { labels: { engine: 'vector_embeddings_db', type: 'pgvector_qdrant' }, value: 0 }
    ]
  )

  // Knowledge Graph Metrics
  output += metric(
    'kb_graph_edges_total',
    'Total cross-references and backlinks between knowledge base concepts',
    'gauge',
    [{ value: graphEdgesTotal }]
  )

  output += metric(
    'kb_graph_nodes_total',
    'Number of interconnected concept nodes in the knowledge graph',
    'gauge',
    [{ value: graphNodesTotal }]
  )

  output += metric(
    'kb_graph_density',
    'Average incoming references per document in knowledge base',
    'gauge',
    [{ value: graphDensity }]
  )

  // Audit, Security & Retrieval Counts
  output += metric(
    'kb_audit_events_total',
    'Cumulative count of audit log actions performed by users and agents',
    'counter',
    Object.entries(actionCounts).map(([action, count]) => ({
      labels: { action },
      value: count
    }))
  )

  output += metric(
    'kb_rag_retrieval_requests_total',
    'Count of retrieval requests made by users and AI assistants',
    'counter',
    [
      { labels: { channel: 'assistant_chat' }, value: assistantQueryCount },
      { labels: { channel: 'semantic_search' }, value: semanticSearchCount },
      { labels: { channel: 'mcp_integration' }, value: mcpConnectCount }
    ]
  )

  output += metric(
    'kb_active_users_total',
    'Distinct users recorded in knowledge base audit log',
    'gauge',
    [{ value: Object.keys(userEventCounts).length }]
  )

  output += metric(
    'kb_security_access_denied_total',
    'Count of unauthorized access attempts blocked by policy (403)',
    'counter',
    [{ value: accessDeniedCount }]
  )

  output += metric(
    'kb_mcp_connections_total',
    'Total count of AI agent MCP server integrations initiated',
    'counter',
    [{ value: mcpConnectCount }]
  )

  // Top interacted documents
  const topPaths = Object.entries(pathEventCounts)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 15)

  output += metric(
    'kb_audit_interactions_by_path',
    'Interaction frequency for top knowledge base paths and articles',
    'gauge',
    topPaths.map(([p, data]) => ({
      labels: { path: p, title: data.title.replace(/[\n\r]/g, ' '), space: data.space },
      value: data.count
    }))
  )

  // Taxonomies and Classifications
  output += metric(
    'kb_documents_by_status',
    'Number of documents grouped by lifecycle status',
    'gauge',
    Object.entries(statusCounts).map(([status, count]) => ({
      labels: { status },
      value: count
    }))
  )

  output += metric(
    'kb_documents_by_type',
    'Number of documents grouped by Diataxis / OKF type',
    'gauge',
    Object.entries(typeCounts).map(([type, count]) => ({
      labels: { type },
      value: count
    }))
  )

  output += metric(
    'kb_okf_trust_level_total',
    'Count of documents by OKF verification trust level',
    'gauge',
    [
      { labels: { level: 'unverified' }, value: unverifiedCount },
      { labels: { level: 'machine_confirmed' }, value: machineConfirmedCount },
      { labels: { level: 'human_reviewed' }, value: humanReviewedCount }
    ]
  )

  // --- Corporate Users & Access Control Metrics ---
  const userTotal = SYNTHETIC_USERS.length
  const agentCount = SYNTHETIC_USERS.filter((u) => u.isAgent).length
  const uniqueDepartments = new Set(SYNTHETIC_USERS.map((u) => u.department)).size

  output += metric(
    'kb_user_total',
    'Total registered corporate user and agent accounts in knowledge base',
    'gauge',
    [{ value: userTotal }]
  )

  output += metric(
    'kb_user_agents_total',
    'Total registered AI agent accounts in knowledge base',
    'gauge',
    [{ value: agentCount }]
  )

  output += metric(
    'kb_user_departments_total',
    'Number of distinct organizational departments using knowledge base',
    'gauge',
    [{ value: uniqueDepartments }]
  )

  // Per-user access stats
  const userAccessStats = SYNTHETIC_USERS.map((u) => {
    let allowedCount = 0
    for (const space of DEFAULT_SPACES_POLICY) {
      if (checkUserSpaceAccess(u, space.id)) allowedCount++
    }
    return {
      user: u.name,
      email: u.email,
      role: u.roleTitle,
      department: u.department,
      status: u.status,
      isAgent: u.isAgent ? 'yes' : 'no',
      allowedCount
    }
  })

  output += metric(
    'kb_user_accessible_spaces',
    'Count of knowledge base spaces accessible to specific corporate user',
    'gauge',
    userAccessStats.map((item) => ({
      labels: {
        user: item.user,
        email: item.email,
        role: item.role,
        department: item.department,
        agent: item.isAgent
      },
      value: item.allowedCount
    }))
  )

  // Space authorization stats
  const spaceAuthStats = DEFAULT_SPACES_POLICY.map((space) => {
    let authorizedUsers = 0
    for (const u of SYNTHETIC_USERS) {
      if (checkUserSpaceAccess(u, space.id)) authorizedUsers++
    }
    return {
      space: space.label,
      space_id: space.id,
      access_class: space.access?.class || 'internal',
      authorizedUsers
    }
  })

  output += metric(
    'kb_space_authorized_users_total',
    'Total corporate users authorized to access specific space',
    'gauge',
    spaceAuthStats.map((s) => ({
      labels: { space: s.space, space_id: s.space_id, access_class: s.access_class },
      value: s.authorizedUsers
    }))
  )

  // Explicit User-to-Space Permissions Matrix
  const matrixItems: Array<{ labels: Record<string, string>; value: number }> = []
  for (const u of SYNTHETIC_USERS) {
    for (const space of DEFAULT_SPACES_POLICY) {
      const allowed = checkUserSpaceAccess(u, space.id)
      matrixItems.push({
        labels: {
          user: u.name,
          space: space.label,
          space_id: space.id,
          access_class: space.access?.class || 'internal'
        },
        value: allowed ? 1 : 0
      })
    }
  }

  output += metric(
    'kb_user_space_permission',
    'Authorization status for user on space (1=granted, 0=denied)',
    'gauge',
    matrixItems
  )

  output += metric(
    'kb_audit_by_user_total',
    'Cumulative audit actions per user account or agent',
    'counter',
    Object.entries(userEventCounts).map(([user, count]) => ({
      labels: { user },
      value: count
    }))
  )

  // --- GitOps Observability Metrics ---
  const gitops = await getGitOpsStatus(event).catch(() => null)
  if (gitops) {
    output += metric(
      'kb_gitops_commit_info',
      'Information about currently deployed Git commit and branch',
      'gauge',
      [{
        labels: {
          commit: gitops.shortCommit,
          branch: gitops.branch,
          author: gitops.author
        },
        value: 1
      }]
    )

    output += metric(
      'kb_gitops_sync_state',
      'GitOps synchronization state (1=active)',
      'gauge',
      [
        { labels: { state: 'synced' }, value: gitops.syncState === 'synced' ? 1 : 0 },
        { labels: { state: 'drift' }, value: gitops.syncState === 'drift' ? 1 : 0 },
        { labels: { state: 'syncing' }, value: gitops.syncState === 'syncing' ? 1 : 0 },
        { labels: { state: 'error' }, value: gitops.syncState === 'error' ? 1 : 0 }
      ]
    )

    output += metric(
      'kb_gitops_uncommitted_files_count',
      'Count of modified and untracked files in local working directory',
      'gauge',
      [{ value: gitops.uncommittedChangesCount }]
    )
  }

  // --- Multi-Repo Spaces Metrics ---
  const spacesList = await getSpacesStatus().catch(() => [])
  output += metric(
    'kb_gitops_spaces_total',
    'Total registered category spaces in multi-repo architecture',
    'gauge',
    [{ value: spacesList.length }]
  )

  output += metric(
    'kb_gitops_space_repo_status',
    'Git repository status for each knowledge base space category',
    'gauge',
    spacesList.map(s => ({
      labels: {
        space_id: s.id,
        space: s.label,
        category: s.category,
        branch: s.branch,
        access_class: s.accessClass,
        status: s.status
      },
      value: 1
    }))
  )

  // Runtime Node.js metrics
  output += metric(
    'nodejs_process_uptime_seconds',
    'Process uptime in seconds',
    'gauge',
    [{ value: Math.floor(uptime) }]
  )

  output += metric(
    'nodejs_heap_used_bytes',
    'Process heap memory used in bytes',
    'gauge',
    [{ value: memory.heapUsed }]
  )

  output += metric(
    'nodejs_resident_set_size_bytes',
    'Process resident set size (RSS) in bytes',
    'gauge',
    [{ value: memory.rss }]
  )

  return output
})
