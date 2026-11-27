import { defineEventHandler, createError } from 'h3'

export default defineEventHandler(async (event) => {
  const path = event.path || ''

  // 1. Guard raw markdown export routes (/raw/**)
  if (path.startsWith('/raw/')) {
    // Extract actual document path, e.g. /raw/grr/stadii.md -> /grr/stadii
    const rawDocPath = path
      .replace(/^\/raw/, '')
      .replace(/\.md(\?.*)?$/, '')
      .replace(/\/index$/, '') || '/'

    const user = resolveUserFromEvent(event)

    // Check authorization against Keycloak/OPA rules
    if (!isPathAuthorized(rawDocPath, user.groups)) {
      await logAuditEvent(event, 'access_denied', {
        path: rawDocPath,
        metadata: { attemptedRoute: path }
      })

      throw createError({
        statusCode: 403,
        statusMessage: 'Доступ к исходному тексту документа ограничен политикой безопасности Keycloak/OPA.'
      })
    }

    // Log legitimate raw access in audit trail
    await logAuditEvent(event, 'raw_export', {
      path: rawDocPath,
      metadata: { rawUrl: path }
    })
  }
})
