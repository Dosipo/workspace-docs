import type { H3Event } from 'h3'
import { getHeader, getRequestIP } from 'h3'
import { promises as fs } from 'node:fs'
import { resolve } from 'node:path'

export interface AuditRecord {
  id: string
  action: 'copy_markdown' | 'raw_export' | 'page_view_restricted' | 'access_denied' | 'view_history' | 'mcp_connect'
  timestamp: string
  userId: string
  userName: string
  userEmail: string
  userGroups: string[]
  path: string
  title?: string
  ip: string
  userAgent: string
  metadata?: Record<string, unknown>
}

const AUDIT_LOG_DIR = resolve(process.cwd(), '.audit')
const AUDIT_LOG_FILE = resolve(AUDIT_LOG_DIR, 'audit-trail.jsonl')

let isDirCreated = false

/**
 * Record an audit log event to audit-trail.jsonl and structured stdout
 */
export async function logAuditEvent(
  event: H3Event,
  action: AuditRecord['action'],
  details: {
    path: string
    title?: string
    metadata?: Record<string, unknown>
  }
): Promise<AuditRecord> {
  const user = resolveUserFromEvent(event)
  const ip = getRequestIP(event, { xForwardedFor: true }) || '127.0.0.1'
  const userAgent = getHeader(event, 'user-agent') || 'unknown'

  const record: AuditRecord = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    action,
    timestamp: new Date().toISOString(),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    userGroups: user.groups,
    path: details.path,
    title: details.title,
    ip,
    userAgent,
    metadata: details.metadata
  }

  // Print structured JSON to console for Docker / ELK / Loki collection
  console.info(`[AUDIT_TRAIL] ${JSON.stringify(record)}`)

  // Persist to local JSONL file
  try {
    if (!isDirCreated) {
      await fs.mkdir(AUDIT_LOG_DIR, { recursive: true })
      isDirCreated = true
    }
    await fs.appendFile(AUDIT_LOG_FILE, JSON.stringify(record) + '\n', 'utf-8')
  } catch (err) {
    console.error('Failed to append to audit log file:', err)
  }

  return record
}
