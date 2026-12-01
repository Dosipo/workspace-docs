// Exports content/ as an OKF v0.3 bundle and checks it.
// Usage: npm run okf:export -- [--out=dist/okf] [--space=ai] [--groups=all,engineering]
//   --space   only pages of these spaces (comma-separated ids from lib/spaces.ts)
//   --groups  only pages that these access groups can read
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkBundle, exportBundle } from '../lib/okf-bundle.js'
import { SPACES, matchSpace } from '../lib/spaces.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, v = ''] = a.replace(/^--/, '').split('=')
  return [k, v]
}))
const out = join(root, args.out || 'dist/okf')
const spaceIds = args.space ? new Set(args.space.split(',')) : null
const groups = args.groups ? new Set(args.groups.split(',')) : null

for (const id of spaceIds ?? []) {
  if (!SPACES.some(s => s.id === id)) {
    console.error(`Unknown space "${id}". Known: ${SPACES.map(s => s.id).join(', ')}`)
    process.exit(2)
  }
}

const include = (sitePath) => {
  const space = matchSpace(sitePath, SPACES)
  if (spaceIds && !spaceIds.has(space?.id)) return false
  if (groups && space) {
    const allowed = space.access.groups ?? []
    if (!allowed.includes('all') && !allowed.some(g => groups.has(g))) return false
  }
  return true
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])
}

const contentDir = join(root, 'content')
const sources = walk(contentDir)
  .filter(f => f.endsWith('.md') || f.endsWith('.navigation.yml'))
  .map(f => ({ path: relative(contentDir, f).split(sep).join('/'), text: readFileSync(f, 'utf8') }))

const files = exportBundle(sources, {
  siteUrl: process.env.KB_SITE_URL || 'https://wiki.multicaareal.ru',
  include,
  includeLog: !spaceIds && !groups,
})

rmSync(out, { recursive: true, force: true })
for (const file of files) {
  mkdirSync(dirname(join(out, file.path)), { recursive: true })
  writeFileSync(join(out, file.path), file.text)
}

const { errors, problems, warnings, broken } = checkBundle(files)
const concepts = files.filter(f => !/(^|\/)(index|log)\.md$/.test(f.path)).length
console.log(`OKF bundle: ${relative(root, out)} — ${files.length} files, ${concepts} concepts`)
for (const [label, list] of [['error', errors], ['problem', problems], ['broken', broken], ['warning', warnings]]) {
  for (const item of list) console.log(`  ${label}  ${item}`)
}
console.log(`errors ${errors.length}, problems ${problems.length}, broken links ${broken.length}, warnings ${warnings.length}`)
process.exit(errors.length || problems.length ? 1 : 0)
