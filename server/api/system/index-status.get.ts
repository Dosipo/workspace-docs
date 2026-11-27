import { defineEventHandler } from 'h3'
import { promises as fs } from 'node:fs'
import { resolve } from 'node:path'

const START_TIME = Date.now()
let lastReindexAt = new Date().toISOString()

export default defineEventHandler(async (event) => {
  const allDocs = await queryCollection(event, 'docs').select('path').all()

  // 1. Check MCP connectivity
  let mcpStatus: 'healthy' | 'unreachable' = 'unreachable'
  try {
    const port = process.env.PORT || '3000'
    const res = await fetch(`http://127.0.0.1:${port}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream'
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' })
    })
    if (res.status === 200) {
      mcpStatus = 'healthy'
    }
  } catch {
    mcpStatus = 'unreachable'
  }

  // 2. Check LiteLLM connectivity
  let litellmStatus: 'healthy' | 'unreachable' = 'unreachable'
  try {
    const llmUrl = process.env.LITELLM_URL || 'https://litellm.geotech.user.events/v1'
    const res = await fetch(`${llmUrl}/models`, {
      headers: { Authorization: `Bearer ${process.env.LITELLM_KEY || 'sk-W_Up2GbCTCif8AaTaAwWpA'}` }
    })
    if (res.ok) {
      litellmStatus = 'healthy'
    }
  } catch {
    litellmStatus = 'unreachable'
  }

  // 3. Check Keycloak configuration
  const keycloakConfigured = Boolean(process.env.KEYCLOAK_ISSUER || process.env.NUXT_PUBLIC_KEYCLOAK_URL)

  // 4. Check audit log storage
  let auditStorageStatus: 'writable' | 'readonly' | 'missing' = 'missing'
  try {
    const auditDir = resolve(process.cwd(), '.audit')
    await fs.mkdir(auditDir, { recursive: true })
    const testFile = resolve(auditDir, '.health')
    await fs.writeFile(testFile, 'ok', 'utf-8')
    await fs.unlink(testFile)
    auditStorageStatus = 'writable'
  } catch {
    auditStorageStatus = 'readonly'
  }

  const overallStatus = allDocs.length > 0 && mcpStatus === 'healthy' ? 'operational' : 'degraded'

  return {
    status: overallStatus,
    indexing: {
      state: 'ready',
      engine: 'nuxt-content-v3-docus',
      documentsIndexed: allDocs.length,
      lastIndexedAt: lastReindexAt,
      cacheValid: true,
    },
    uptimeSeconds: Math.floor((Date.now() - START_TIME) / 1000),
    services: {
      contentCollection: {
        status: allDocs.length > 0 ? 'healthy' : 'empty',
        count: allDocs.length
      },
      mcpServer: {
        status: mcpStatus,
        endpoint: '/mcp'
      },
      llmProxy: {
        status: litellmStatus,
        provider: 'LiteLLM',
        model: 'anthropic/claude-haiku-5-5'
      },
      keycloakSso: {
        status: keycloakConfigured ? 'configured' : 'dev_mode',
        realm: process.env.KEYCLOAK_REALM || 'master'
      },
      auditLogger: {
        status: auditStorageStatus,
        file: '.audit/audit-trail.jsonl'
      }
    }
  }
})
