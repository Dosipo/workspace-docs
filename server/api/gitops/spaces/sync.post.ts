import { defineEventHandler, readBody, createError } from 'h3'
import { syncSpaceRepository, getSpacesStatus } from '../../../utils/spacesSync'
import { resolveUserFromEvent } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = resolveUserFromEvent(event)
  const body = await readBody(event).catch(() => ({}))
  const spaceId = body?.spaceId

  if (spaceId) {
    const result = await syncSpaceRepository(spaceId, event)
    return result
  }

  // Sync all spaces if no specific ID provided
  const spaces = await getSpacesStatus()
  const results = []

  for (const s of spaces) {
    try {
      const res = await syncSpaceRepository(s.id, event)
      results.push({ spaceId: s.id, success: true, message: res.message })
    } catch (err: any) {
      results.push({ spaceId: s.id, success: false, error: err.message })
    }
  }

  return {
    triggeredBy: user.name,
    results
  }
})
