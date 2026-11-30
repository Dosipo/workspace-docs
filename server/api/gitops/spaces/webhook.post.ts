import { defineEventHandler, readBody, getQuery, getHeader, createError } from 'h3'
import { matchSpaceFromGitLabPayload, syncSpaceRepository } from '../../../utils/spacesSync'
import { logAuditEvent } from '../../../utils/audit'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const webhookSecret = process.env.GITOPS_WEBHOOK_SECRET || config.gitops?.webhookSecret

  // Optional token verification for security
  const receivedToken = getHeader(event, 'x-gitlab-token')
  if (webhookSecret && receivedToken && receivedToken !== webhookSecret) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid GitLab webhook secret token'
    })
  }

  const query = getQuery(event)
  const body = await readBody(event).catch(() => ({}))
  const spaceQuery = typeof query.space === 'string' ? query.space : undefined

  const matchedSpace = matchSpaceFromGitLabPayload(body, spaceQuery)

  if (!matchedSpace) {
    return {
      received: true,
      matched: false,
      message: 'Webhook received but payload does not match any registered space repository in spaces.config.ts'
    }
  }

  console.log(`[GitOps Space Webhook] Triggering auto-sync for space "${matchedSpace.id}" (${matchedSpace.label})`)

  try {
    const syncResult = await syncSpaceRepository(matchedSpace.id, event)

    await logAuditEvent(event, 'spaces_sync' as any, {
      path: matchedSpace.mountPath,
      metadata: {
        channel: 'gitlab_webhook',
        spaceId: matchedSpace.id,
        ref: body?.ref,
        commit: body?.after
      }
    })

    return {
      received: true,
      matched: true,
      spaceId: matchedSpace.id,
      syncResult
    }
  } catch (err: any) {
    return {
      received: true,
      matched: true,
      spaceId: matchedSpace.id,
      success: false,
      error: err.message
    }
  }
})
