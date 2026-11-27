import { defineEventHandler, getQuery } from 'h3'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const path = typeof query.path === 'string' ? query.path : ''
  if (!path) {
    return { backlinks: [], count: 0 }
  }

  const user = resolveUserFromEvent(event)
  const backlinks = await getAuthorizedBacklinks(event, path, user.groups)

  return {
    path,
    count: backlinks.length,
    backlinks
  }
})
