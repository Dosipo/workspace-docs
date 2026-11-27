import { defineEventHandler } from 'h3'
import { resolveUserFromEvent } from '../../utils/auth'
import { logAuditEvent } from '../../utils/audit'

export default defineEventHandler(async (event) => {
  const user = resolveUserFromEvent(event)

  await logAuditEvent(event, 'reindex_triggered' as any, {
    path: '/api/system/reindex',
    metadata: { triggeredBy: user.name }
  })

  // Nuxt Content automatically invalidates its dev memory cache on save,
  // we rebuild the inverted graph index
  await getBacklinksIndex(event)
  const allDocs = await queryCollection(event, 'docs').select('path').all()

  return {
    success: true,
    reindexedAt: new Date().toISOString(),
    documentsCount: allDocs.length,
    message: 'Индекс графа знаний и метаданных успешно обновлен'
  }
})
