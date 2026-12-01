export interface NavSource {
  title: string
  path: string
  page?: false
  navigation?: unknown
  children?: NavSource[]
}

export interface NavNode {
  value: string
  label: string
  href?: string
  children?: NavNode[]
}

const visible = (item: NavSource) =>
  item.navigation !== false && !item.path.startsWith('/.') && item.title !== 'Okf Authors'

export function toNavNodes(items: NavSource[]): NavNode[] {
  return items.filter(visible).map((item) => {
    // A folder's index page comes as a child with the folder's own path.
    const own = item.children?.find(child => child.path === item.path)
    const rest = item.children?.filter(child => child !== own)
    const children = rest?.length ? toNavNodes(rest) : undefined
    return {
      value: item.path,
      label: item.title,
      href: item.page === false && !own ? undefined : item.path,
      ...(children?.length ? { children } : {}),
    }
  })
}

// The tree item for a route: the page itself, or the closest ancestor in the tree.
export function currentNode(path: string, nodes: NavNode[]): string | null {
  let best: string | null = null
  const walk = (list: NavNode[]) => {
    for (const node of list) {
      if (path === node.value || path.startsWith(`${node.value}/`)) {
        if (!best || node.value.length > best.length) best = node.value
      }
      if (node.children) walk(node.children)
    }
  }
  walk(nodes)
  return best
}
