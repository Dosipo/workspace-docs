import { posix } from 'node:path'
import { parse, parseDocument } from 'yaml'

// Builds an OKF v0.3 bundle from the Docus content tree and checks a bundle against the spec.
// content/ stays Docus-native (numbered folders, site-path links, frontmatter in index.md);
// the export maps it to plain bundle paths, relative .md links and absolute resource URLs.
// Spec: https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md

export const OKF_VERSION = '0.3'
export const OVERVIEW = 'overview.md'
const BUNDLE_TITLE = 'База знаний Ареал Девелопмент'

const FRONTMATTER = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/
const FENCE = /^\s*(```|~~~)/
const SITE_LINK = /\]\((\/[^)\s]*)((?:\s+"[^"]*")?)\)/g
const DOCUS_ONLY_KEYS = ['navigation']

const stripPrefix = segment => segment.replace(/^\d+\./, '')
const orderOf = segment => (/^(\d+)\./.exec(segment)?.[1] ?? Number.POSITIVE_INFINITY)

/** Splits a Markdown file into frontmatter source and body. */
export function splitFrontmatter(text) {
  const match = FRONTMATTER.exec(text)
  if (!match) return { frontmatter: null, body: text }
  return { frontmatter: match[1], body: text.slice(match[0].length) }
}

/** `3.modeli/1.claude.md` → `/modeli/claude`, `3.modeli/index.md` → `/modeli`, `index.md` → `/`. */
export function sitePathOf(contentPath) {
  const segments = contentPath.replace(/\.md$/, '').split('/').map(stripPrefix)
  if (segments.at(-1) === 'index') segments.pop()
  return `/${segments.join('/')}`
}

function rewriteBody(body, mapTarget) {
  let fenced = false
  return body
    .split('\n')
    .map((line) => {
      if (FENCE.test(line)) {
        fenced = !fenced
        return line
      }
      if (fenced) return line
      return line.replace(SITE_LINK, (_, target, title) => `](${mapTarget(target)}${title})`)
    })
    .join('\n')
}

function entryLine(title, target, description) {
  const text = String(title).replace(/[[\]]/g, '')
  return description ? `* [${text}](${target}) - ${String(description).replace(/\s+/g, ' ').trim()}` : `* [${text}](${target})`
}

/**
 * @param {{ path: string, text: string }[]} sources files under content/, posix paths relative to it
 * @param {{ siteUrl: string, include?: (sitePath: string) => boolean, includeLog?: boolean }} options
 * @returns {{ path: string, text: string }[]}
 */
export function exportBundle(sources, options) {
  const siteUrl = options.siteUrl.replace(/\/$/, '')
  const include = options.include ?? (() => true)
  const dirTitles = new Map()
  const pages = []
  let home = {}
  let log = null

  for (const file of sources) {
    const name = posix.basename(file.path)
    if (name === '.navigation.yml') {
      const nav = parse(file.text) ?? {}
      if (nav.title) dirTitles.set(posix.dirname(file.path).split('/').map(stripPrefix).join('/'), nav.title)
      continue
    }
    if (!name.endsWith('.md') || file.path.split('/').some(s => s.startsWith('.'))) continue
    if (file.path === 'log.md') {
      log = file
      continue
    }
    const { frontmatter, body } = splitFrontmatter(file.text)
    const fm = frontmatter ? parse(frontmatter) ?? {} : {}
    const sitePath = sitePathOf(file.path)
    if (sitePath === '/') {
      home = fm
      continue
    }
    if (!include(sitePath)) continue
    const isIndex = name === 'index.md'
    const dir = sitePath.slice(1)
    const bundlePath = isIndex ? `${dir}/${OVERVIEW}` : `${dir}.md`
    const order = file.path.split('/').map(orderOf)
    pages.push({ file, fm, frontmatter, body, sitePath, bundlePath, isIndex, order })
  }

  const bySitePath = new Map(pages.map(p => [p.sitePath, p.bundlePath]))
  const seen = new Set()
  for (const page of pages) {
    if (seen.has(page.bundlePath)) throw new Error(`OKF export: two pages map to ${page.bundlePath}`)
    seen.add(page.bundlePath)
  }

  const mapper = from => (target) => {
    const [rawPath, fragment] = target.split('#', 2)
    const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath
    const bundlePath = bySitePath.get(path)
    const hash = fragment === undefined ? '' : `#${fragment}`
    if (!bundlePath) return `${siteUrl}${target}`
    const relative = posix.relative(posix.dirname(from), bundlePath)
    return `${relative}${hash}`
  }

  const files = []
  for (const page of pages) {
    const mapTarget = mapper(page.bundlePath)
    let head = ''
    if (page.frontmatter !== null) {
      const doc = parseDocument(page.frontmatter)
      for (const key of DOCUS_ONLY_KEYS) doc.delete(key)
      const resource = doc.get('resource')
      if (typeof resource === 'string' && resource.startsWith('/')) doc.set('resource', `${siteUrl}${resource}`)
      const sourcesNode = doc.get('sources', true)
      for (const item of sourcesNode?.items ?? []) {
        const value = item?.get?.('resource')
        if (typeof value === 'string' && value.startsWith('/')) item.set('resource', mapTarget(value))
      }
      head = `---\n${doc.toString({ lineWidth: 0 })}---\n`
    }
    files.push({ path: page.bundlePath, text: head + rewriteBody(page.body, mapTarget) })
  }

  // index.md in every directory: a listing for progressive disclosure (§8).
  const dirs = new Map([['', []]])
  const ensureDir = (dir) => {
    if (dirs.has(dir)) return
    dirs.set(dir, [])
    const parent = posix.dirname(dir) === '.' ? '' : posix.dirname(dir)
    ensureDir(parent)
    dirs.get(parent).push({ kind: 'dir', dir })
  }
  for (const page of pages) {
    const dir = posix.dirname(page.bundlePath) === '.' ? '' : posix.dirname(page.bundlePath)
    ensureDir(dir)
    dirs.get(dir).push({ kind: 'page', page })
  }

  const overviewOf = dir => pages.find(p => p.bundlePath === `${dir}/${OVERVIEW}`)
  const orderKey = (entry) => {
    if (entry.kind === 'page') return entry.page.isIndex ? [-1] : entry.page.order
    return overviewOf(entry.dir)?.order.slice(0, -1) ?? pages.find(p => p.bundlePath.startsWith(`${entry.dir}/`))?.order ?? []
  }
  const compare = (a, b) => {
    const [x, y] = [orderKey(a), orderKey(b)]
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const d = (x[i] ?? 0) - (y[i] ?? 0)
      if (d) return d
    }
    return 0
  }

  for (const [dir, entries] of dirs) {
    const overview = overviewOf(dir)
    const heading = dir === ''
      ? BUNDLE_TITLE
      : dirTitles.get(dir) ?? overview?.fm.title ?? posix.basename(dir)
    const lines = [...entries].sort(compare).map((entry) => {
      if (entry.kind === 'page') {
        const target = posix.relative(dir || '.', entry.page.bundlePath)
        return entryLine(entry.page.fm.title ?? posix.basename(target, '.md'), target, entry.page.fm.description)
      }
      const sub = overviewOf(entry.dir)
      const title = dirTitles.get(entry.dir) ?? sub?.fm.title ?? posix.basename(entry.dir)
      return entryLine(title, `${posix.relative(dir || '.', entry.dir)}/`, sub?.fm.description)
    })
    let head = ''
    if (dir === '') {
      const meta = parseDocument('{}')
      meta.contents = meta.createNode({
        okf_version: OKF_VERSION,
        title: BUNDLE_TITLE,
        description: home.description ?? undefined,
      })
      head = `---\n${meta.toString({ lineWidth: 0 })}---\n\n`
    }
    files.push({ path: dir ? `${dir}/index.md` : 'index.md', text: `${head}# ${heading}\n\n${lines.join('\n')}\n` })
  }

  if (log && (options.includeLog ?? true)) {
    const { body } = splitFrontmatter(log.text)
    files.push({ path: 'log.md', text: rewriteBody(body, mapper('log.md')) })
  }

  return files.sort((a, b) => a.path.localeCompare(b.path))
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/
const isTimestamp = value => value instanceof Date || DATE_ONLY.test(String(value)) || DATE_TIME.test(String(value))
const STATUSES = new Set(['draft', 'stable', 'deprecated'])
const asList = value => (value == null || value === '' ? [] : Array.isArray(value) ? value : [value])
const MD_LINK = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g

/**
 * Checks bundle files against OKF v0.3.
 * `errors` break conformance (§11.1); `problems` are invalid values of defined keys;
 * `broken` are in-bundle links and path fields that do not resolve (allowed by §6.1, reported anyway).
 * @param {{ path: string, text: string }[]} files
 */
export function checkBundle(files) {
  const errors = []
  const problems = []
  const warnings = []
  const broken = []
  const paths = new Set(files.map(f => f.path))
  const dirs = new Set(files.filter(f => posix.basename(f.path) === 'index.md').map(f => posix.dirname(f.path)))

  const resolves = (from, target) => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) return true
    const clean = decodeURI(target.split('#')[0])
    const resolved = clean.startsWith('/') ? posix.normalize(clean.slice(1)) : posix.join(posix.dirname(from), clean)
    if (resolved.startsWith('..')) return true // outside the bundle: external
    if (clean.endsWith('/')) return dirs.has(resolved.replace(/\/$/, '') || '.')
    return paths.has(resolved)
  }

  for (const file of files.filter(f => f.path.endsWith('.md'))) {
    const name = posix.basename(file.path)
    const isRoot = !file.path.includes('/')
    const { frontmatter, body } = splitFrontmatter(file.text)
    if (file.text.startsWith('---\n') && frontmatter === null) errors.push(`${file.path}: frontmatter is not closed`)
    let fm = null
    if (frontmatter !== null) {
      const doc = parseDocument(frontmatter, { uniqueKeys: true })
      if (doc.errors.length) errors.push(`${file.path}: YAML: ${doc.errors[0].message.split('\n')[0]}`)
      else {
        fm = doc.toJS() ?? {}
        if (typeof fm !== 'object' || Array.isArray(fm)) errors.push(`${file.path}: frontmatter is not a mapping`)
      }
    }

    if (name === 'index.md') {
      if (frontmatter !== null && !isRoot) errors.push(`${file.path}: index.md in a subdirectory must have no frontmatter (§8)`)
      if (isRoot && fm && fm.okf_version !== OKF_VERSION) warnings.push(`index.md: okf_version is ${JSON.stringify(fm.okf_version)}, expected "${OKF_VERSION}"`)
      if (!/^#{1,6} /m.test(body) || !/^\* \[/m.test(body)) warnings.push(`${file.path}: index has no heading or entries`)
    } else if (name === 'log.md') {
      if (frontmatter !== null) errors.push(`${file.path}: log.md must have no frontmatter (§9)`)
      const dates = [...body.matchAll(/^## (.+)$/gm)].map(m => m[1].trim())
      const bad = dates.filter(d => !DATE_ONLY.test(d))
      if (bad.length) problems.push(`${file.path}: date headings not in YYYY-MM-DD: ${bad.slice(0, 3).join(', ')}`)
      if (dates.some((d, i) => i && d > dates[i - 1])) problems.push(`${file.path}: dates are not newest first`)
    } else if (!fm?.type) {
      warnings.push(`${file.path}: no type, not a concept`)
    } else {
      const p = msg => problems.push(`${file.path}: ${msg}`)
      if (fm.generated != null && fm.generated !== '') {
        if (!fm.generated.by) p('generated.by is required')
        if (fm.generated.at != null && !isTimestamp(fm.generated.at)) p(`generated.at is not RFC 3339: ${fm.generated.at}`)
      }
      for (const event of asList(fm.verified)) {
        if (!event?.by || !event?.at) p('verified event needs by and at')
        else if (!isTimestamp(event.at)) p(`verified.at is not RFC 3339: ${event.at}`)
      }
      if (fm.stale_after != null && fm.stale_after !== '' && !isTimestamp(fm.stale_after)) p(`stale_after is not RFC 3339: ${fm.stale_after}`)
      if (fm.status != null && fm.status !== '' && !STATUSES.has(fm.status)) p(`unknown status ${fm.status}`)
      if (fm.superseded_by && fm.status !== 'deprecated') p('superseded_by without status: deprecated')
      for (const source of asList(fm.sources)) {
        if (!source?.resource) p('sources entry without resource')
        else if (source.last_modified != null && !isTimestamp(source.last_modified)) p(`sources.last_modified is not RFC 3339: ${source.last_modified}`)
        else if (/^(\/|\.)/.test(String(source.resource)) && !resolves(file.path, String(source.resource))) broken.push(`${file.path}: sources → ${source.resource}`)
      }
      for (const key of ['resource', 'superseded_by']) {
        const value = fm[key]
        if (typeof value === 'string' && !/^[a-z][a-z0-9+.-]*:/i.test(value) && !resolves(file.path, value)) broken.push(`${file.path}: ${key} → ${value}`)
      }
    }

    let fenced = false
    for (const line of body.split('\n')) {
      if (FENCE.test(line)) fenced = !fenced
      if (fenced) continue
      for (const [, target] of line.matchAll(MD_LINK)) {
        if (!resolves(file.path, target)) broken.push(`${file.path}: link → ${target}`)
      }
    }
  }
  return { errors, problems, warnings, broken }
}
