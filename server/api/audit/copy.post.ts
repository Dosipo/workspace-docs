import { defineEventHandler, readBody } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const path = typeof body?.path === 'string' ? body.path : '/'
  const title = typeof body?.title === 'string' ? body.title : undefined

  // Verify caller permissions for this path
  const user = resolveUserFromEvent(event)
  if (!isPathAuthorized(path, user.groups)) {
    await logAuditEvent(event, 'access_denied', {
      path,
      title,
      metadata: { reason: 'Unauthorized copy attempt' }
    })
    throw createError({
      statusCode: 403,
      statusMessage: 'Доступ ограничен политикой безопасности.'
    })
  }

  // Record audit trail event
  const record = await logAuditEvent(event, 'copy_markdown', {
    path,
    title,
    metadata: { trigger: 'button_copy_markdown' }
  })

  return {
    ok: true,
    auditId: record.id,
    timestamp: record.timestamp
  }
})
