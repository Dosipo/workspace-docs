#!/usr/bin/env node
// Turns a Scout digest (scout-digest skill output) into a page of the «Рынок и аналитика» section.
//
//   node scripts/research-import.mjs digest-tech-2026-11-29.md --pdf=digest-tech-2026-11-29.pdf
//   node scripts/research-import.mjs digest-month-2026-11.md --status=stable
//
// The stream (market, tech, reg, tmc, month) is taken from the file name; it selects the theme
// folder and the author. The PDF is copied to public/files/rynok/.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parse } from 'yaml'

export const STREAMS = {
  market: { dir: '2.rynok-i-otrasl', agent: 'scout-market', name: 'Аналитик рынка' },
  tech: { dir: '1.ii-i-tehnologii', agent: 'scout-tech', name: 'Скаут технологий' },
  reg: { dir: '3.regulyatorika', agent: 'scout-reg', name: 'Аналитик регуляторики' },
  tmc: { dir: '4.ceny-i-tmc', agent: 'scout-tmc', name: 'Аналитик ТМЦ' },
  month: { dir: '5.obzory', agent: 'scout-editor', name: 'Редактор Scout' },
}

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'mai', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr']

function chartToDsl(json) {
  const charts = [].concat(JSON.parse(json))
  return charts.map((c) => {
    const type = ['bar', 'hbar', 'line', 'area', 'pie', 'stacked'].includes(c.type) ? c.type : 'bar'
    const lines = [`title: ${c.title}`, `type: ${type}`]
    if (c.unit?.trim()) lines.push(`unit: ${c.unit.trim()}`)
    lines.push(['Показатель', ...c.series.map(s => s.name)].join(' | '))
    c.categories.forEach((cat, i) => lines.push([cat, ...c.series.map(s => s.values[i] ?? '')].join(' | ')))
    const source = c.source ? `\nИсточник: ${c.source}.\n` : ''
    return '```chart\n' + lines.join('\n') + '\n```\n' + source
  }).join('\n')
}

const plain = s => s.replace(/\*\*/g, '').replace(/\*Для нас:\*/g, 'Для нас:').replace(/(^|\s)\*([^*\n]+)\*(?=[\s.,;:)]|$)/g, '$1$2')

export function convertDigest(text, { stream, pdfName, status = 'draft', now = new Date() }) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!m) throw new Error('digest has no frontmatter')
  const fm = parse(m[1])
  let body = m[2]
  const meta = STREAMS[stream]

  const h1 = body.match(/^# (.+)$/m)
  const title = h1 ? h1[1].trim() : fm.title
  body = body.replace(/^# .+\n+/m, '')

  // «> **Главное за неделю**» quote block → «## Кратко» list
  body = body.replace(/^> \*\*[^*]+\*\*\n((?:>.*\n?)+)/m, (_, quote) =>
    '## Кратко\n\n' + quote.split('\n').map(l => l.replace(/^> ?/, '')).join('\n').trim() + '\n\n')

  const summary = [...body.matchAll(/^- \*\*(.+?)\*\*/gm)].slice(0, 2).map(x => x[1].replace(/\.$/, ''))

  if (Array.isArray(fm.kpi) && fm.kpi.length) {
    const rows = fm.kpi.map(k => `| ${k.label} | ${k.value} | ${k.delta ?? ''} | ${k.note ?? ''} |`)
    const table = '## Ключевые цифры\n\n| Показатель | Значение | Изменение | Откуда |\n|---|---|---|---|\n' + rows.join('\n') + '\n\n'
    body = body.replace(/^(## (?!Кратко).+)$/m, table + '$1')
  }

  body = body.replace(/```chart\n([\s\S]*?)```\n?/g, (_, json) => {
    try { return chartToDsl(json) } catch { return '' }
  })
  body = plain(body).replace(/^## Источники и методика$/m, '## Источники и ограничения')

  const links = new Map()
  for (const [, label, url] of body.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)) {
    if (!links.has(url)) links.set(url, label)
  }

  const published = String(fm.date ?? '')
  const iso = published.replace(/^(\d\d)\.(\d\d)\.(\d{4})$/, '$3-$2-$1')
  const today = now.toLocaleDateString('ru-RU', { timeZone: 'Europe/Moscow' })
  const at = now.toISOString().replace(/\.\d+Z$/, 'Z')
  const author = `{ id: ${meta.agent}/multica, name: ${meta.name} }`
  const importer = '{ id: claude/opus-5-5, name: Claude Opus 5.5 }'
  const q = s => JSON.stringify(String(s))

  const pdfLine = pdfName ? `\n## Оригинал\n\n[PDF выпуска](/files/rynok/${pdfName}) — та же версия с вёрсткой Scout.\n` : ''
  let description = `${fm.kicker} Scout за ${fm.period}: ${summary.join('; ')}.`
  if (description.length > 180) description = `${fm.kicker} Scout за ${fm.period}: ${summary[0]}.`

  const front = [
    '---',
    `title: ${q(title)}`,
    `description: ${q(description)}`,
    'navigation:',
    `  title: ${q(stream === 'month' ? fm.title : `Неделя ${fm.period}`)}`,
    'type: Digest',
    `status: ${status}`,
    `published: ${q(published)}`,
    `period: ${q(fm.period)}`,
    `publisher: Scout · ${meta.name}`,
    `tags: [digest, scout, ${stream}]`,
    'sources:',
    ...(pdfName ? [`  - { resource: ${q(`file:${pdfName}`)}, title: PDF выпуска, last_modified: ${q(iso)} }`] : []),
    ...[...links].map(([url, label]) => `  - { resource: ${q(url)}, title: ${q(label)} }`),
    `created: ${q(today)}`,
    `updated: ${q(today)}`,
    `created_by: ${author}`,
    `updated_by: ${importer}`,
    'contributors:',
    `  - ${author}`,
    `  - ${importer}`,
    `generated: { by: ${meta.agent}/multica, at: ${q(at)} }`,
    '---',
    '',
  ].join('\n')

  return front + body.trim().replace(/\n{3,}/g, '\n\n') + '\n' + pdfLine
}

// Weekly pages are named by the last day of the period, monthly ones by the month.
export function slugFor(stream, period) {
  const [dd, mm, yyyy] = period.match(/(\d\d)\.(\d\d)\.(\d{4})\s*$/).slice(1)
  if (stream === 'month') return `${MONTHS[Number(mm) - 1]}-${yyyy}`
  return `nedelya-${yyyy}-${mm}-${dd}`
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const input = args.find(a => !a.startsWith('--'))
  const opt = k => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3)
  if (!input) {
    console.error('usage: research-import.mjs <digest.md> [--pdf=file.pdf] [--status=draft|stable]')
    process.exit(1)
  }
  const stream = opt('stream') ?? basename(input).match(/^digest-(\w+)-/)?.[1]
  if (!STREAMS[stream]) throw new Error(`unknown stream "${stream}", expected ${Object.keys(STREAMS).join(', ')}`)
  const pdf = opt('pdf')
  const text = readFileSync(input, 'utf8')
  const page = convertDigest(text, { stream, pdfName: pdf && basename(pdf), status: opt('status') ?? 'draft' })
  const period = page.match(/^period: "(.+)"$/m)[1]
  const root = join(import.meta.dirname, '..')
  const target = join(root, 'content', '11.rynok', STREAMS[stream].dir, `${slugFor(stream, period)}.md`)
  if (existsSync(target) && !args.includes('--force')) throw new Error(`${target} exists, use --force to replace`)
  writeFileSync(target, page)
  if (pdf) {
    mkdirSync(join(root, 'public', 'files', 'rynok'), { recursive: true })
    copyFileSync(pdf, join(root, 'public', 'files', 'rynok', basename(pdf)))
  }
  console.log(target)
}
