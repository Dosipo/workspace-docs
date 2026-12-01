// Checks any directory as an OKF v0.3 bundle.
// Usage: npm run okf:check -- <dir>   (default dist/okf)
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { checkBundle } from '../lib/okf-bundle.js'

const dir = process.argv[2] || 'dist/okf'

function walk(d) {
  return readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith('.')) return []
    return e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]
  })
}

const files = walk(dir).map(f => ({ path: relative(dir, f).split(sep).join('/'), text: f.endsWith('.md') ? readFileSync(f, 'utf8') : '' }))
const { errors, problems, warnings, broken } = checkBundle(files)
for (const [label, list] of [['error', errors], ['problem', problems], ['broken', broken], ['warning', warnings]]) {
  for (const item of list) console.log(`${label}  ${item}`)
}
console.log(`${dir}: ${files.length} files — errors ${errors.length}, problems ${problems.length}, broken links ${broken.length}, warnings ${warnings.length}`)
process.exit(errors.length ? 1 : 0)
