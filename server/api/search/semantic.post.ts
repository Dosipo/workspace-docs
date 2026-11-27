import { defineEventHandler, readBody } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const query = typeof body?.query === 'string' ? body.query.trim().toLowerCase() : ''
  const spaceId = typeof body?.space === 'string' ? body.space : undefined
  const limit = typeof body?.limit === 'number' ? Math.min(body.limit, 20) : 10

  if (!query) {
    return { results: [], total: 0 }
  }

  const user = resolveUserFromEvent(event)
  const words = query.split(/\s+/).filter(w => w.length > 1)

  // Fetch all pages
  const allPages = await queryCollection(event, 'docs')
    .select('title', 'description', 'path')
    .all()

  // Filter by user permissions under Keycloak
  const authorizedPages = allPages.filter(p => isPathAuthorized(p.path, user.groups))

  // Filter by space if requested
  const filteredPages = spaceId
    ? authorizedPages.filter(p => {
        const space = DEFAULT_SPACES_POLICY.find(s => s.id === spaceId)
        return space ? space.paths.some(root => p.path === root || p.path.startsWith(`${root}/`)) : true
      })
    : authorizedPages

  // Relevance ranking
  const scored = []
  for (const page of filteredPages) {
    let score = 0
    const titleLower = (page.title || '').toLowerCase()
    const descLower = (page.description || '').toLowerCase()
    const pathLower = page.path.toLowerCase()

    if (titleLower.includes(query)) score += 10
    if (descLower.includes(query)) score += 5
    if (pathLower.includes(query)) score += 3

    for (const w of words) {
      if (titleLower.includes(w)) score += 4
      if (descLower.includes(w)) score += 2
      if (pathLower.includes(w)) score += 1
    }

    if (score > 0) {
      scored.push({
        path: page.path,
        title: page.title,
        description: page.description,
        score
      })
    }
  }

  scored.sort((a, b) => b.score - a.score)
  const results = scored.slice(0, limit)

  return {
    query,
    total: scored.length,
    results
  }
})
