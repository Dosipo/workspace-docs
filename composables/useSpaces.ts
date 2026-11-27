import type { ContentNavigationItem } from '@nuxt/content'

export interface Space {
  id: string
  label: string
  description?: string
  cluster?: string
  icon?: string
  access?: {
    class?: 'open' | 'internal' | 'restricted'
    groups?: string[]
  }
  paths: string[]
  to?: string
}

const isWithin = (path: string, root: string) => path === root || path.startsWith(`${root}/`)

export function useSpaces() {
  const route = useRoute()
  const appConfig = useAppConfig()
  const navigation = inject<Ref<ContentNavigationItem[] | null | undefined>>('navigation', ref([]))
  const { canAccess } = useUser()

  // Spaces list filtered by user's access rights
  const spaces = computed<Space[]>(() =>
    ((appConfig.spaces as Space[] | undefined) || [])
      .filter(space => canAccess(space))
      .map(space => ({
        ...space,
        to: space.to || space.paths[0] || '/'
      }))
  )

  // Find space matching the current route path
  const current = computed<Space | undefined>(() => {
    return spaces.value.find(space => space.paths.some(root => isWithin(route.path, root))) || spaces.value[0]
  })

  // Group spaces by cluster (e.g. "Недра и производство", "IT и ИИ")
  const clusters = computed(() => {
    const map = new Map<string, Space[]>()
    for (const space of spaces.value) {
      const cluster = space.cluster || 'Другие разделы'
      if (!map.has(cluster)) {
        map.set(cluster, [])
      }
      map.get(cluster)!.push(space)
    }
    return Array.from(map.entries()).map(([name, items]) => ({
      name,
      items
    }))
  })

  // Navigation tree for the active space only
  const roots = computed(() => {
    const space = current.value
    if (!space) return navigation.value || []

    const items = (navigation.value || []).filter(item =>
      space.paths.some(root => isWithin(item.path, root))
    )
    // A space made of a single folder shows that folder's content directly
    const only = items.length === 1 ? items[0] : undefined
    return only?.children?.length ? only.children : items
  })

  const groups = computed(() => roots.value.filter(item => item.children?.length))
  const pages = computed(() => roots.value.filter(item => !item.children?.length))

  return {
    spaces,
    current,
    clusters,
    groups,
    pages
  }
}
