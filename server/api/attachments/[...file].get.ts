import { defineEventHandler, createError, sendRedirect } from 'h3'

export default defineEventHandler(async (event) => {
  const filePath = event.context.params?.file || ''
  if (!filePath) {
    throw createError({ statusCode: 400, statusMessage: 'Имя файла не указано' })
  }

  const user = resolveUserFromEvent(event)

  // Verify access policy (match attachment directory to space access)
  const simulatedDocPath = `/${filePath.split('/')[0]}`
  if (!isPathAuthorized(simulatedDocPath, user.groups)) {
    await logAuditEvent(event, 'access_denied', {
      path: `/attachments/${filePath}`,
      metadata: { reason: 'Unauthorized attachment download attempt' }
    })
    throw createError({ statusCode: 403, statusMessage: 'Доступ к файлу ограничен политикой безопасности.' })
  }

  // Audit trail record for attachment download
  await logAuditEvent(event, 'raw_export', {
    path: `/attachments/${filePath}`,
    metadata: { type: 'attachment_download' }
  })

  // In production with S3 / SeaweedFS configured:
  const s3BaseUrl = process.env.ATTACHMENTS_S3_ENDPOINT
  if (s3BaseUrl) {
    const downloadUrl = `${s3BaseUrl.replace(/\/$/, '')}/${filePath}`
    return sendRedirect(event, downloadUrl)
  }

  // Development metadata response
  return {
    file: filePath,
    authenticated: true,
    user: user.name,
    status: 'ready',
    message: 'Файл верифицирован в хранилище вложений'
  }
})
