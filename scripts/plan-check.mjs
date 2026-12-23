#!/usr/bin/env node
// Checks that a page plan in parts is complete and tidy (guide/PLAN-FILES.md). Reads only; changes nothing.
// Run from the project's root:
//   node <kit>/scripts/plan-check.mjs            every plan in docs/build-kit/pages/
//   node <kit>/scripts/plan-check.mjs home       one plan (also: header-footer)
// Prints "OK …" or one "PROBLEM <file>: <what>" line for each thing to fix, and exits 1 when there is any.
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.env.CLAUDE_PROJECT_DIR || process.cwd()
const PAGES = path.join(ROOT, 'docs/build-kit/pages')
const read = (file) => {
  try {
    return fs.readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}
const rel = (file) => path.relative(PAGES, file)
const problems = []
const bad = (file, what) => problems.push(`PROBLEM ${rel(file)}: ${what}`)

const cells = (line) => line.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim())

/** Every Markdown table in the text: its heading ("## …" above it), column names and rows. */
function tables(text) {
  const found = []
  let table = null
  let heading = ''
  for (const line of text.split('\n')) {
    if (/^#{1,6} /.test(line)) heading = line.replace(/^#+ /, '').trim()
    if (!line.startsWith('|')) table = null
    else if (!table) found.push((table = { heading, head: cells(line).map((h) => h.toLowerCase()), rows: [] }))
    else if (!/^\|[\s:|-]+$/.test(line)) table.rows.push(cells(line))
  }
  return found
}

/** The text under one "## heading" (any level), up to the next heading of the same or a higher level. */
function under(text, name) {
  const lines = text.split('\n')
  const at = lines.findIndex((l) => /^#{2,6} /.test(l) && l.replace(/^#+ /, '').trim().toLowerCase().startsWith(name))
  if (at < 0) return null
  const level = lines[at].match(/^#+/)[0].length
  const end = lines.findIndex((l, i) => i > at && /^#{1,6} /.test(l) && l.match(/^#+/)[0].length <= level)
  return lines.slice(at + 1, end < 0 ? undefined : end).join('\n').trim()
}

const noteIds = (text) =>
  tables(text)
    .filter((t) => t.head.includes('phase') && t.head.includes('status'))
    .flatMap((t) => t.rows.map((r) => r[0]))
    .filter((id) => /^N\d+$/.test(id))

/** One section's file: everything a build agent needs, and no Status (that is the overview's). */
function checkSectionFile(file, { decision = '', half = false } = {}) {
  const text = read(file)
  if (!text.trim()) {
    bad(file, 'the file is missing or empty')
    return ''
  }
  const need = (name, why) => {
    const body = under(text, name)
    if (body === null) bad(file, `no "## ${why}" part`)
    else if (!body) bad(file, `"## ${why}" is empty (write the rows, or one line saying there are none)`)
    return body ?? ''
  }
  if (!half) {
    const row = need('plan row', 'Plan row')
    if (row && !/\d+:\d+/.test(row)) bad(file, 'the plan row has no Figma node ID')
    if (tables(row).some((t) => t.head.includes('status'))) bad(file, 'the plan row has a Status column: a Status is written only in the overview')
  }
  if (half || !/reuse/i.test(decision)) need('values from figma', 'Values from Figma')
  if (half || /new|variant/i.test(decision)) need('fields', 'Fields')
  need('designer notes', 'Designer notes & behaviour')
  need('responsive decisions', 'Responsive decisions')
  if (/^[*\s]*Status:/im.test(text)) bad(file, 'has a "Status:" line: a Status is written only in the overview')
  return text
}

function checkPlan(slug) {
  const overview = path.join(PAGES, `${slug}.md`)
  const dir = path.join(PAGES, slug)
  const text = read(overview)
  if (!text) return bad(overview, 'the plan was not found')
  if (!fs.existsSync(dir)) return console.log(`OK ${slug}: a one-file plan (made before kit 1.14.0), nothing to check`)

  const before = problems.length
  if (!/^[*\s]*Status:/im.test(text)) bad(overview, 'no "Status:" line under the title')
  const texts = [[overview, text]]
  const used = new Set()

  if (slug === 'header-footer') {
    const parts = tables(text).find((t) => t.head.includes('status') && !t.head.includes('phase') && t.head.some((h) => /part|section/.test(h)))
    if (!parts) bad(overview, 'no "## Parts" table with a Status column')
    else if (!parts.rows.some((r) => /footer/i.test(r.join(' ')))) bad(overview, 'no part in "## Parts" names the footer')
    for (const half of ['header.md', 'footer.md']) {
      used.add(half)
      texts.push([path.join(dir, half), checkSectionFile(path.join(dir, half), { half: true }) ?? ''])
    }
  } else {
    const inventory = tables(text).find((t) => t.head.some((h) => /section/.test(h)) && t.head.includes('status'))
    if (!inventory) return bad(overview, 'no section inventory table with a Status column')
    const col = (name) => inventory.head.findIndex((h) => h.startsWith(name))
    if (col('file') < 0) bad(overview, 'the inventory has no File column')
    for (const row of inventory.rows.filter((r) => /^\d/.test(r[0]))) {
      const status = row[col('status')] ?? ''
      const link = ((row[col('file')] ?? '').match(/\(([^)]+\.md)\)/) || (row[col('file')] ?? '').match(/([\w./-]+\.md)/) || [])[1]
      if (!status) bad(overview, `section ${row[0]} has no Status`)
      if (!link) {
        // A section that is not planned yet has no file. Every other one needs it.
        if (!/^later/i.test(status)) bad(overview, `section ${row[0]} has no file in the File column`)
        continue
      }
      const file = path.resolve(PAGES, link)
      used.add(path.basename(file))
      texts.push([file, checkSectionFile(file, { decision: row[col('decision')] ?? '' }) ?? ''])
    }
  }

  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !used.has(f))) {
    bad(path.join(dir, f), slug === 'header-footer' ? 'not one of header.md and footer.md' : 'no inventory row in the overview links to this file')
  }

  // A notes row ID names one row, whichever file it is in.
  const seen = new Map()
  for (const [file, t] of texts) {
    for (const id of noteIds(t)) {
      if (seen.has(id)) bad(file, `notes row ${id} is also in ${rel(seen.get(id))}: an ID is used once in a plan`)
      else seen.set(id, file)
    }
  }
  if (problems.length === before) console.log(`OK ${slug}: ${texts.length - 1} section files, ${seen.size} notes rows`)
}

const arg = process.argv[2]
if (arg === '--help' || arg === '-h') {
  console.log('node plan-check.mjs [page slug | header-footer]   checks the plan files in docs/build-kit/pages/')
  process.exit(0)
}
if (!fs.existsSync(PAGES)) {
  console.log(`PROBLEM: ${PAGES} was not found. Run this from the project's root folder.`)
  process.exit(1)
}
const slugs = arg
  ? [arg.replace(/\.md$/, '')]
  : fs.readdirSync(PAGES).filter((f) => f.endsWith('.md') && !['INDEX.md', 'BLOCKS.md'].includes(f)).map((f) => f.slice(0, -3))
for (const slug of slugs) checkPlan(slug)
for (const line of problems) console.log(line)
process.exit(problems.length ? 1 : 0)
