import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { resolve } from 'node:path'
import { existsSync, promises as fs } from 'node:fs'
import YAML from 'yaml'

const execFileAsync = promisify(execFile)

interface CommitLog {
  hash: string
  author: string
  email: string
  date: string
  message: string
  additions?: number
  deletions?: number
}

interface DiffLine {
  type: 'header' | 'hunk' | 'add' | 'del' | 'normal'
  text: string
  oldLine?: number
  newLine?: number
}

function parseFrontmatter(raw: string): Record<string, any> {
  if (!raw.startsWith('---')) return {}
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return {}
  try {
    return (YAML.parse(match[1]) as Record<string, any>) || {}
  } catch {
    return {}
  }
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const pathParam = String(query.path || '').trim()
  const targetCommit = String(query.commit || '').trim()

  if (!pathParam) {
    throw createError({ statusCode: 400, message: 'Параметр path обязателен' })
  }

  const rootDir = process.cwd()
  const contentDir = resolve(rootDir, 'content')

  let cleanPath = pathParam.replace(/^\/+/, '').replace(/\/+$/, '')

  const candidates = [
    resolve(contentDir, `${cleanPath}.md`),
    resolve(contentDir, cleanPath, 'index.md'),
  ]

  let matchedFile = candidates.find((c) => existsSync(c))

  if (!matchedFile) {
    const segments = cleanPath.split('/')
    let currentSearchDir = contentDir

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i]
      const isLast = i === segments.length - 1

      if (!existsSync(currentSearchDir)) break
      const entries = await fs.readdir(currentSearchDir)

      const found = entries.find((e) => {
        const withoutPrefix = e.replace(/^\d+\./, '')
        const withoutExt = withoutPrefix.replace(/\.md$/, '')
        return withoutExt === seg || e === seg
      })

      if (!found) break

      const nextTarget = resolve(currentSearchDir, found)
      if (isLast) {
        if (found.endsWith('.md')) {
          matchedFile = nextTarget
        } else if (existsSync(resolve(nextTarget, 'index.md'))) {
          matchedFile = resolve(nextTarget, 'index.md')
        }
      } else {
        currentSearchDir = nextTarget
      }
    }
  }

  // If a specific commit is requested, return its detailed diff
  if (targetCommit) {
    if (!matchedFile || !existsSync(matchedFile)) {
      throw createError({ statusCode: 404, message: 'Файл не найден' })
    }

    try {
      const { stdout } = await execFileAsync(
        'git',
        ['show', '--unified=3', '--stat', targetCommit, '--', matchedFile],
        { cwd: rootDir }
      )

      // Parse git show output
      const lines = stdout.split('\n')
      let author = ''
      let date = ''
      let fullMessage = ''
      let inMessage = false
      let diffStartIndex = -1

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        if (line.startsWith('Author:')) {
          author = line.replace('Author:', '').trim()
        } else if (line.startsWith('Date:')) {
          date = line.replace('Date:', '').trim()
          inMessage = true
          continue
        } else if (line.startsWith('diff --git')) {
          diffStartIndex = i
          break
        } else if (inMessage) {
          if (line.startsWith('---') && lines[i + 1]?.includes('|')) {
            // stat section started
            inMessage = false
          } else if (line.trim()) {
            fullMessage += (fullMessage ? '\n' : '') + line.trim()
          }
        }
      }

      const diffLines: DiffLine[] = []
      let additions = 0
      let deletions = 0

      if (diffStartIndex !== -1) {
        let curOld = 0
        let curNew = 0

        for (let i = diffStartIndex; i < lines.length; i++) {
          const rawLine = lines[i]
          if (rawLine.startsWith('@@')) {
            const hunkMatch = rawLine.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/)
            if (hunkMatch) {
              curOld = parseInt(hunkMatch[1], 10)
              curNew = parseInt(hunkMatch[2], 10)
            }
            diffLines.push({ type: 'hunk', text: rawLine })
          } else if (rawLine.startsWith('+') && !rawLine.startsWith('+++')) {
            additions++
            diffLines.push({
              type: 'add',
              text: rawLine.slice(1),
              newLine: curNew++,
            })
          } else if (rawLine.startsWith('-') && !rawLine.startsWith('---')) {
            deletions++
            diffLines.push({
              type: 'del',
              text: rawLine.slice(1),
              oldLine: curOld++,
            })
          } else if (rawLine.startsWith(' ')) {
            diffLines.push({
              type: 'normal',
              text: rawLine.slice(1),
              oldLine: curOld++,
              newLine: curNew++,
            })
          } else if (
            rawLine.startsWith('diff --git') ||
            rawLine.startsWith('index ') ||
            rawLine.startsWith('--- ') ||
            rawLine.startsWith('+++ ')
          ) {
            diffLines.push({ type: 'header', text: rawLine })
          }
        }
      }

      return {
        hash: targetCommit,
        author,
        date,
        message: fullMessage,
        additions,
        deletions,
        diffLines,
      }
    } catch (err: any) {
      throw createError({
        statusCode: 500,
        message: `Ошибка получения diff для коммита ${targetCommit}: ${err.message}`,
      })
    }
  }

  // Otherwise return commit list + frontmatter
  let frontmatter: Record<string, any> = {}
  if (matchedFile && existsSync(matchedFile)) {
    try {
      const raw = await fs.readFile(matchedFile, 'utf-8')
      frontmatter = parseFrontmatter(raw)
    } catch {
      // ignore
    }
  }

  const commits: CommitLog[] = []

  if (matchedFile && existsSync(matchedFile)) {
    try {
      // Use numstat to get additions and deletions per commit
      const { stdout } = await execFileAsync(
        'git',
        ['log', '--pretty=format:COMMIT_START%n%h|%an|%ae|%ad|%s', '--numstat', '--date=short', '-n', '30', '--', matchedFile],
        { cwd: rootDir }
      )

      if (stdout && stdout.trim()) {
        const blocks = stdout.split('COMMIT_START\n').filter(Boolean)
        for (const block of blocks) {
          const lines = block.trim().split('\n')
          const header = lines[0]
          if (!header) continue
          const [hash, author, email, date, ...msgParts] = header.split('|')
          if (!hash || !author) continue

          let adds = 0
          let dels = 0
          for (let j = 1; j < lines.length; j++) {
            const statMatch = lines[j].match(/^(\d+)\s+(\d+)/)
            if (statMatch) {
              adds += parseInt(statMatch[1], 10)
              dels += parseInt(statMatch[2], 10)
            }
          }

          commits.push({
            hash,
            author,
            email: email || '',
            date: date || '',
            message: msgParts.join('|') || '',
            additions: adds,
            deletions: dels,
          })
        }
      }
    } catch {
      // ignore
    }
  }

  if (commits.length === 0 && frontmatter.created) {
    commits.push({
      hash: 'draft',
      author: frontmatter.created_by?.name || 'Даниил Осипов',
      email: '',
      date: frontmatter.created,
      message: 'Создание страницы',
      additions: 1,
      deletions: 0,
    })
    if (frontmatter.updated && frontmatter.updated !== frontmatter.created) {
      commits.unshift({
        hash: 'latest',
        author: frontmatter.updated_by?.name || 'Редактор базы знаний',
        email: '',
        date: frontmatter.updated,
        message: 'Обновление сведений и метаданных',
        additions: 1,
        deletions: 0,
      })
    }
  }

  return {
    path: pathParam,
    filePath: matchedFile ? matchedFile.replace(rootDir, '') : null,
    created: frontmatter.created || null,
    created_by: frontmatter.created_by || null,
    updated: frontmatter.updated || null,
    updated_by: frontmatter.updated_by || null,
    contributors: frontmatter.contributors || [],
    commits,
  }
})
