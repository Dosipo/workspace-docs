import { defineEventHandler, readBody } from 'h3'
import { executeGitOpsSync } from '../../utils/gitops'
import { resolveUserFromEvent } from '../../utils/auth'
import { logAuditEvent } from '../../utils/audit'

export default defineEventHandler(async (event) => {
  const user = resolveUserFromEvent(event)
  const body = await readBody(event).catch(() => ({}))
  const pull = Boolean(body?.pull)

  const result = await executeGitOpsSync({
    event,
    triggeredBy: user.name,
    pull
  })

  await logAuditEvent(event, 'gitops_sync' as any, {
    path: '/api/gitops/sync',
    metadata: {
      triggeredBy: user.name,
      commit: result.status.shortCommit,
      branch: result.status.branch,
      syncState: result.status.syncState,
      uncommittedCount: result.status.uncommittedChangesCount
    }
  })

  return result
})
