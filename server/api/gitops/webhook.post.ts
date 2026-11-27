import { defineEventHandler, readBody, getHeader, createError } from 'h3'
import { executeGitOpsSync } from '../../utils/gitops'
import { logAuditEvent } from '../../utils/audit'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const webhookSecret = process.env.GITOPS_WEBHOOK_SECRET || config.gitops?.webhookSecret

  // Optional webhook signature / secret token verification
  const receivedToken = getHeader(event, 'x-gitlab-token') || getHeader(event, 'x-hub-signature-256')
  if (webhookSecret && receivedToken && receivedToken !== webhookSecret) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid GitOps webhook secret token'
    })
  }

  const body = await readBody(event).catch(() => ({}))
  const ref = body?.ref || body?.after || 'push'
  const commitsCount = body?.total_commits_count || body?.commits?.length || 1

  console.log(`[GitOps Webhook] Received push event for ref: ${ref}, commits: ${commitsCount}`)

  const result = await executeGitOpsSync({
    event,
    triggeredBy: 'gitops-webhook',
    pull: true
  })

  await logAuditEvent(event, 'gitops_sync' as any, {
    path: '/api/gitops/webhook',
    metadata: {
      channel: 'webhook',
      ref,
      commit: result.status.shortCommit,
      syncState: result.status.syncState
    }
  })

  return {
    received: true,
    ref,
    reconciliation: result
  }
})
