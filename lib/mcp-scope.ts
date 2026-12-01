import { SPACES, isWithin, matchSpace } from './spaces'

// What an MCP connection may see: one space from the catalog, or a page with its subpages.
export type McpScope =
  | { kind: 'all' }
  | { kind: 'space', id: string }
  | { kind: 'path', path: string }

export function normalizePath(path: string): string {
  const trimmed = `/${path.trim().replace(/^\/+|\/+$/g, '')}`
  return trimmed === '/' ? '/' : trimmed
}

export function parseScope(query: { space?: unknown, path?: unknown }): McpScope | { error: string } {
  const path = typeof query.path === 'string' ? query.path.trim() : ''
  const space = typeof query.space === 'string' ? query.space.trim() : ''
  if (path) return { kind: 'path', path: normalizePath(path) }
  if (!space) return { kind: 'all' }
  if (!SPACES.some(s => s.id === space)) {
    return { error: `Unknown space "${space}". Known spaces: ${SPACES.map(s => s.id).join(', ')}` }
  }
  return { kind: 'space', id: space }
}

// A page belongs to the space whose root is the longest match, as in the sidebar,
// so a page under a nested space root is not counted in the parent space.
export function inScope(pagePath: string, scope: McpScope): boolean {
  if (scope.kind === 'all') return true
  if (scope.kind === 'path') return scope.path === '/' || isWithin(pagePath, scope.path)
  return matchSpace(pagePath, SPACES)?.id === scope.id
}

export function describeScope(scope: McpScope): string {
  if (scope.kind === 'all') return 'the whole knowledge base'
  if (scope.kind === 'path') return `page ${scope.path} and its subpages`
  const space = SPACES.find(s => s.id === scope.id)
  return `space "${space?.label ?? scope.id}" (${scope.id})`
}
