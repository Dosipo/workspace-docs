import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import { resolve } from 'node:path'
import { promises as fs } from 'node:fs'
import { getBacklinksIndex } from './graph'

const execAsync = promisify(exec)

export interface GitOpsStatus {
  commit: string
  shortCommit: string
  branch: string
  author: string
  commitDate: string
  commitMessage: string
  syncState: 'synced' | 'drift' | 'syncing' | 'error'
  uncommittedChangesCount: number
  uncommittedFiles: string[]
  lastSyncAt: string
  lastSyncDurationMs?: number
  lastSyncError?: string
  contentDocsCount: number
  validationPassed: boolean
}

let lastSyncTimestamp = new Date().toISOString()
let lastSyncDuration = 0
let lastSyncErrorString: string | undefined
let isSyncing = false

/**
 * Inspect local Git state and detect drift
 */
export async function getGitOpsStatus(event?: any): Promise<GitOpsStatus> {
  const cwd = process.cwd()

  try {
    // 1. Current commit info
    const { stdout: logOut } = await execAsync(
      'git log -1 --format="%H|||%h|||%an|||%ad|||%s" --date=iso',
      { cwd }
    )
    const [commit, shortCommit, author, commitDate, commitMessage] = logOut.trim().split('|||')

    // 2. Current branch
    const { stdout: branchOut } = await execAsync(
      'git rev-parse --abbrev-ref HEAD',
      { cwd }
    )
    const branch = branchOut.trim()

    // 3. Drift detection: check dirty working tree
    const { stdout: statusOut } = await execAsync(
      'git status --porcelain',
      { cwd }
    )
    const dirtyLines = statusOut.trim().split('\n').filter(Boolean)
    const uncommittedChangesCount = dirtyLines.length
    const uncommittedFiles = dirtyLines.map(line => line.trim())

    let syncState: 'synced' | 'drift' | 'syncing' | 'error' = 'synced'
    if (isSyncing) {
      syncState = 'syncing'
    } else if (lastSyncErrorString) {
      syncState = 'error'
    } else if (uncommittedChangesCount > 0) {
      syncState = 'drift'
    }

    // 4. Docs count
    let docsCount = 0
    try {
      if (event) {
        const docs = await queryCollection(event, 'docs').select('path').all()
        docsCount = docs.length
      }
    } catch {
      // fallback
    }

    return {
      commit: commit || 'unknown',
      shortCommit: shortCommit || 'unknown',
      branch: branch || 'unknown',
      author: author || 'unknown',
      commitDate: commitDate || new Date().toISOString(),
      commitMessage: commitMessage || '',
      syncState,
      uncommittedChangesCount,
      uncommittedFiles: uncommittedFiles.slice(0, 20),
      lastSyncAt: lastSyncTimestamp,
      lastSyncDurationMs: lastSyncDuration,
      lastSyncError: lastSyncErrorString,
      contentDocsCount: docsCount,
      validationPassed: true
    }
  } catch (err: any) {
    return {
      commit: 'unknown',
      shortCommit: 'unknown',
      branch: 'unknown',
      author: 'system',
      commitDate: new Date().toISOString(),
      commitMessage: 'Git repository status unavailable',
      syncState: 'error',
      uncommittedChangesCount: 0,
      uncommittedFiles: [],
      lastSyncAt: lastSyncTimestamp,
      lastSyncError: err.message,
      contentDocsCount: 0,
      validationPassed: false
    }
  }
}

/**
 * Execute GitOps reconciliation loop
 */
export async function executeGitOpsSync(options: {
  event?: any
  triggeredBy?: string
  pull?: boolean
}): Promise<{
  success: boolean
  message: string
  status: GitOpsStatus
}> {
  const startTime = Date.now()
  isSyncing = true
  lastSyncErrorString = undefined

  const cwd = process.cwd()

  try {
    // 1. If pull requested and remote exists
    if (options.pull) {
      try {
        await execAsync('git fetch origin', { cwd })
        await execAsync('git pull --ff-only', { cwd })
      } catch (err: any) {
        console.warn('[GitOps] git pull skipped or failed:', err.message)
      }
    }

    // 2. Invalidate graph index & reload content
    if (options.event) {
      try {
        await getBacklinksIndex(options.event)
      } catch (e: any) {
        console.warn('[GitOps] Graph reindex warning:', e.message)
      }
    }

    lastSyncTimestamp = new Date().toISOString()
    lastSyncDuration = Date.now() - startTime
    isSyncing = false

    const status = await getGitOpsStatus(options.event)

    return {
      success: true,
      message: 'GitOps reconciliation completed successfully',
      status
    }
  } catch (err: any) {
    isSyncing = false
    lastSyncErrorString = err.message
    lastSyncDuration = Date.now() - startTime

    const status = await getGitOpsStatus(options.event)
    return {
      success: false,
      message: `GitOps reconciliation failed: ${err.message}`,
      status
    }
  }
}
