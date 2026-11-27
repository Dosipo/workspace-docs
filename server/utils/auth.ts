import type { H3Event } from 'h3'
import { getCookie, getHeader } from 'h3'

export interface AuthUser {
  id: string
  name: string
  email: string
  groups: string[]
  devMode?: boolean
}

export interface SpacePolicy {
  id: string
  label: string
  paths: string[]
  access: {
    class?: 'open' | 'internal' | 'restricted'
    groups?: string[]
  }
}

// Role inheritance tree based on kb-taxonomy authz.rego
const ROLE_INHERITANCE: Record<string, string[]> = {
  'kb-admin': ['management', 'engineering', 'legal', 'finance', 'hr', 'it-platform', 'all'],
  'management': ['engineering', 'legal', 'finance', 'hr', 'it-platform', 'all'],
  'engineering': ['all'],
  'it-platform': ['all'],
  'finance': ['all'],
  'legal': ['all'],
  'hr': ['all'],
  'all': []
}

// Expand given roles with inherited roles
export function expandRoles(groups: string[]): Set<string> {
  const result = new Set<string>(groups)
  for (const group of groups) {
    const inherited = ROLE_INHERITANCE[group]
    if (inherited) {
      for (const r of inherited) {
        result.add(r)
      }
    }
  }
  return result
}

// Default spaces policy registry (mirrors app.config.ts)
export const DEFAULT_SPACES_POLICY: SpacePolicy[] = [
  {
    id: 'ai',
    label: 'ИИ и агенты',
    paths: ['/nachalo-raboty', '/instrumenty', '/praktiki', '/spravochnik', '/komanda'],
    access: { class: 'internal', groups: ['all'] }
  },
  {
    id: 'devops',
    label: 'DevOps и кластер',
    paths: ['/devops-arhitektura'],
    access: { class: 'internal', groups: ['it-platform', 'management'] }
  },
  {
    id: 'vibe',
    label: 'Вайб-кодинг',
    paths: ['/instrumenty/vayb-koding'],
    access: { class: 'internal', groups: ['it-platform', 'engineering'] }
  },
  {
    id: 'n8n',
    label: 'Автоматизация n8n',
    paths: ['/instrumenty/n8n'],
    access: { class: 'internal', groups: ['it-platform', 'management'] }
  },
  {
    id: 'grr',
    label: 'Геологоразведка (ГРР)',
    paths: ['/grr'],
    access: { class: 'internal', groups: ['engineering', 'management'] }
  },
  {
    id: 'dobycha',
    label: 'Проекты добычи и ГОК',
    paths: ['/proekty-dobychi'],
    access: { class: 'restricted', groups: ['engineering', 'management'] }
  },
  {
    id: 'estimates',
    label: 'Сметы и расценки',
    paths: ['/proekty-dobychi/smety'],
    access: { class: 'restricted', groups: ['finance', 'management'] }
  },
  {
    id: 'contracts',
    label: 'Договоры и закупки',
    paths: ['/komanda/uslugi'],
    access: { class: 'restricted', groups: ['legal', 'management'] }
  },
  {
    id: 'norms',
    label: 'ГОСТ, СП и СТО',
    paths: ['/spravochnik/okf'],
    access: { class: 'open', groups: ['all'] }
  }
]

/**
 * Resolve user from event context (cookies, authorization header or dev override)
 */
export function resolveUserFromEvent(event: H3Event): AuthUser {
  const config = useRuntimeConfig(event)
  const isKeycloakConfigured = Boolean(config.keycloak?.issuer || config.public?.keycloak?.url)

  // Explicit dev group override via header for testing policies
  const testGroupsHeader = getHeader(event, 'x-user-groups')
  if (testGroupsHeader) {
    const customGroups = testGroupsHeader.split(',').map(g => g.trim()).filter(Boolean)
    return {
      id: 'test-user',
      name: 'Тестовый пользователь',
      email: 'test@company.local',
      groups: customGroups,
      devMode: true
    }
  }

  // Token from cookie or Authorization header
  const token = getCookie(event, 'kb_token') || getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '')

  if (!isKeycloakConfigured) {
    // Development mode fallback
    return {
      id: 'dev-user',
      name: 'Даниил Осипов',
      email: 'daniil@company.local',
      groups: ['all', 'management', 'engineering', 'it-platform'],
      devMode: true
    }
  }

  if (!token) {
    // Unauthenticated guest user
    return {
      id: 'anonymous',
      name: 'Гость',
      email: '',
      groups: ['all']
    }
  }

  // Parse JWT payload (without external crypto dependency for claim extraction)
  try {
    const parts = token.split('.')
    if (parts.length === 3) {
      const payloadStr = Buffer.from(parts[1], 'base64url').toString('utf-8')
      const claims = JSON.parse(payloadStr)
      const groups: string[] = claims.groups || claims.realm_access?.roles || ['all']
      return {
        id: claims.sub || 'sso-user',
        name: claims.name || claims.preferred_username || 'Пользователь',
        email: claims.email || '',
        groups
      }
    }
  } catch (err) {
    console.error('Failed to parse Keycloak JWT token:', err)
  }

  return {
    id: 'sso-user',
    name: 'Пользователь',
    email: '',
    groups: ['all']
  }
}

/**
 * Check if a path is authorized for the given user groups
 */
export function isPathAuthorized(
  path: string,
  userGroups: string[],
  spaces: SpacePolicy[] = DEFAULT_SPACES_POLICY
): boolean {
  if (!path || path === '/') return true

  const expanded = expandRoles(userGroups)
  if (expanded.has('kb-admin')) return true

  // Normalize path
  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  // Find the most specific space matching this path
  const matchedSpace = spaces.find(space =>
    space.paths.some(p => normalizedPath === p || normalizedPath.startsWith(`${p}/`))
  )

  // If no restricted space matches, path is generally accessible
  if (!matchedSpace) return true

  // If space access class is 'open', everyone has access
  if (matchedSpace.access?.class === 'open') return true

  const requiredGroups = matchedSpace.access?.groups || []
  if (requiredGroups.length === 0) return true

  // User must possess at least one of the required groups (or inherited role)
  return requiredGroups.some(req => expanded.has(req))
}
