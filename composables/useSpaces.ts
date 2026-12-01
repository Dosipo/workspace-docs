import type { ContentNavigationItem } from '@nuxt/content'
import { CLUSTERS, matchSpace, type Space } from '~/lib/spaces'

export type { Space }

const isWithin = (path: string, root: string) => path === root || path.startsWith(`${root}/`)

export function useSpaces() {
  const route = useRoute()
  const appConfig = useAppConfig()
  const navigation = inject<Ref<ContentNavigationItem[] | null | undefined>>('navigation', ref([]))
  const { canAccess } = useUser()

  const spaces = computed<Space[]>(() =>
    ((appConfig.spaces as Space[] | undefined) || []).filter(space => canAccess(space)),
  )

  const activeSpaces = computed(() => spaces.value.filter(space => space.status === 'active'))

  const current = computed<Space | undefined>(() => matchSpace(route.path, spaces.value))

  const clusters = computed(() =>
    CLUSTERS.map(name => ({ name, items: spaces.value.filter(space => space.cluster === name) }))
      .filter(cluster => cluster.items.length),
  )

  // A nested space (vibe inside /instrumenty) is cut out of its parent's tree.
  function treeFor(space: Space): ContentNavigationItem[] {
    const nested = new Set(
      spaces.value
        .filter(other => other.id !== space.id)
        .flatMap(other => other.paths)
        .filter(root => space.paths.some(parent => root !== parent && isWithin(root, parent))),
    )
    const prune = (items: ContentNavigationItem[]): ContentNavigationItem[] =>
      items
        .filter(item => !nested.has(item.path))
        .map(item => (item.children ? { ...item, children: prune(item.children) } : item))

    const roots = (navigation.value || []).filter(item =>
      space.paths.some(root => isWithin(root, item.path)),
    )
    const items = prune(roots).flatMap(function pick(item): ContentNavigationItem[] {
      if (space.paths.some(root => isWithin(item.path, root))) return [item]
      return (item.children || []).flatMap(pick)
    })
    const only = items.length === 1 ? items[0] : undefined
    return only?.children?.length ? only.children : items
  }

  const tree = computed(() => (current.value?.status === 'active' ? treeFor(current.value) : []))

  return {
    spaces,
    activeSpaces,
    current,
    clusters,
    tree,
    treeFor,
  }
}
