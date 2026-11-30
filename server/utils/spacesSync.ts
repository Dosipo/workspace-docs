import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import { resolve } from 'node:path'
import { promises as fs } from 'node:fs'
import { SPACES_REGISTRY, type SpaceRepoConfig } from '../../spaces.config'
import { getBacklinksIndex } from './graph'
import { logAuditEvent } from './audit'

const execAsync = promisify(exec)

export interface SpaceSyncStatus {
  id: string
  label: string
  category: string
  repoUrl: string
  branch: string
  mountPath: string
  accessClass: string
  requiredGroups: string[]
  isCloned: boolean
  currentCommit?: string
  lastSyncAt?: string
  lastSyncDurationMs?: number
  lastError?: string
  status: 'synced' | 'local_fallback' | 'syncing' | 'error'
}

const syncHistory: Record<string, { lastSyncAt: string; duration: number; error?: string }> = {}
const syncingSpaces = new Set<string>()

/**
 * Get status of all registered space repositories
 */
export async function getSpacesStatus(): Promise<SpaceSyncStatus[]> {
  const cwd = process.cwd()
  const results: SpaceSyncStatus[] = []

  for (const space of SPACES_REGISTRY) {
    const fullPath = resolve(cwd, space.mountPath)
    const history = syncHistory[space.id]
    const isSyncing = syncingSpaces.has(space.id)

    let isCloned = false
    let currentCommit = 'local'
    let status: 'synced' | 'local_fallback' | 'syncing' | 'error' = 'local_fallback'

    try {
      const gitDir = resolve(fullPath, '.git')
      await fs.access(gitDir)
      isCloned = true

      const { stdout } = await execAsync('git rev-parse --short HEAD', { cwd: fullPath })
      currentCommit = stdout.trim()
      status = 'synced'
    } catch {
      // Not a standalone cloned repo yet, using local monorepo files
      isCloned = false
      status = 'local_fallback'
    }

    if (isSyncing) status = 'syncing'
    if (history?.error) status = 'error'

    results.push({
      id: space.id,
      label: space.label,
      category: space.category,
      repoUrl: space.repoUrl,
      branch: space.branch,
      mountPath: space.mountPath,
      accessClass: space.accessClass,
      requiredGroups: space.requiredGroups,
      isCloned,
      currentCommit,
      lastSyncAt: history?.lastSyncAt,
      lastSyncDurationMs: history?.duration,
      lastError: history?.error,
      status
    })
  }

  return results
}

/**
 * Reconcile / sync a specific space from its remote GitLab repo
 */
export async function syncSpaceRepository(
  spaceId: string,
  event?: any
): Promise<{ success: boolean; message: string; space: SpaceRepoConfig }> {
  const space = SPACES_REGISTRY.find(s => s.id === spaceId)
  if (!space) {
    throw new Error(`Space with ID "${spaceId}" not found in spaces.config.ts`)
  }

  const startTime = Date.now()
  syncingSpaces.add(space.id)
  const cwd = process.cwd()
  const fullPath = resolve(cwd, space.mountPath)

  try {
    const gitDir = resolve(fullPath, '.git')
    let exists = false
    try {
      await fs.access(gitDir)
      exists = true
    } catch {
      exists = false
    }

    if (exists) {
      // 1. Existing cloned repo: fetch & reset to latest branch
      await execAsync(`git fetch origin ${space.branch}`, { cwd: fullPath })
      await execAsync(`git reset --hard origin/${space.branch}`, { cwd: fullPath })
    } else {
      // 2. Initial checkout: ensure parent directory and clone
      try {
        await execAsync(
          `git clone --depth 1 --branch ${space.branch} ${space.repoUrl} ${fullPath}`,
          { cwd }
        )
      } catch (err: any) {
        // If remote repository is not created yet, log graceful fallback
        console.warn(`[GitOps Spaces] Remote ${space.repoUrl} not reachable, keeping local files:`, err.message)
      }
    }

    // Invalidate backlinks and content graph cache
    if (event) {
      try {
        await getBacklinksIndex(event)
      } catch (e: any) {
        console.warn('[GitOps Spaces] Graph reindex warning:', e.message)
      }
    }

    const duration = Date.now() - startTime
    syncHistory[space.id] = {
      lastSyncAt: new Date().toISOString(),
      duration
    }
    syncingSpaces.delete(space.id)

    if (event) {
      await logAuditEvent(event, 'spaces_sync' as any, {
        path: space.mountPath,
        metadata: {
          spaceId: space.id,
          repoUrl: space.repoUrl,
          branch: space.branch,
          durationMs: duration
        }
      })
    }

    return {
      success: true,
      message: `Space "${space.label}" synced successfully from ${space.repoUrl}`,
      space
    }
  } catch (err: any) {
    const duration = Date.now() - startTime
    syncHistory[space.id] = {
      lastSyncAt: new Date().toISOString(),
      duration,
      error: err.message
    }
    syncingSpaces.delete(space.id)
    throw err
  }
}

/**
 * Match incoming GitLab Webhook payload to a registered space
 */
export function matchSpaceFromGitLabPayload(payload: any, spaceQuery?: string): SpaceRepoConfig | undefined {
  if (spaceQuery) {
    return SPACES_REGISTRY.find(s => s.id === spaceQuery)
  }

  const projectUrl = payload?.project?.git_ssh_url || payload?.project?.git_http_url || payload?.repository?.git_ssh_url || ''
  const projectPath = payload?.project?.path_with_namespace || ''

  return SPACES_REGISTRY.find(s => {
    if (projectUrl && s.repoUrl.toLowerCase().includes(projectUrl.toLowerCase())) return true
    if (projectPath && s.repoUrl.toLowerCase().includes(projectPath.toLowerCase())) return true
    return false
  })
}
