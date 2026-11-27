export interface User {
  id: string
  name: string
  email: string
  groups: string[]
}

export function useUser() {
  const appConfig = useAppConfig()

  const { data } = useFetch('/api/auth/user', {
    key: 'kb-current-user',
    default: () => ({
      authenticated: true,
      devMode: true,
      user: {
        id: 'dev-user',
        name: 'Даниил Осипов',
        email: 'daniil@company.local',
        groups: ['all', 'management', 'engineering', 'it-platform']
      }
    })
  })

  const user = computed<User | null>(() => data.value?.user || null)
  const isAuthenticated = computed(() => Boolean(data.value?.authenticated))
  const isDevMode = computed(() => Boolean(data.value?.devMode))
  const groups = computed<string[]>(() => user.value?.groups || [])

  // Check if current user has at least one of the required groups
  function hasGroup(required: string[] | string): boolean {
    if (!required) return true
    const list = Array.isArray(required) ? required : [required]
    if (list.length === 0) return true
    // Management and admin have access to everything
    if (groups.value.includes('management') || groups.value.includes('kb-admin')) return true
    return list.some(g => groups.value.includes(g))
  }

  // Check access to a space or page based on access policy
  function canAccess(item: { access?: { groups?: string[], class?: string } }): boolean {
    if (!item?.access) return true
    if (item.access.class === 'open') return true
    if (!item.access.groups || item.access.groups.length === 0) return true
    return hasGroup(item.access.groups)
  }

  // Check access for a concrete route path
  function canAccessPath(path: string): boolean {
    if (!path || path === '/') return true
    const spaces = (appConfig.spaces as Array<{ paths: string[], access?: { class?: string, groups?: string[] } }>) || []
    const matchedSpace = spaces.find(s => s.paths.some(p => path === p || path.startsWith(`${p}/`)))
    if (!matchedSpace) return true
    return canAccess(matchedSpace)
  }

  return {
    user,
    isAuthenticated,
    isDevMode,
    groups,
    hasGroup,
    canAccess,
    canAccessPath
  }
}
