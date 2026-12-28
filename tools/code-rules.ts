/**
 * code:rules: checks section code against the build guide's rules that a pattern can prove
 * (GUIDE-BUILD.md → Rules A, Rules B, and the code checker's list). It reads files only.
 *
 *   pnpm code:rules                                   # src/blocks, src/components, the front-end CSS
 *   pnpm code:rules src/blocks/SplitPanel.ts src/components/marly/sections/SplitPanel.tsx
 *   pnpm code:rules src/components/marly/sections     # a folder
 *
 * Prints, for each file, one line for each problem with its line number and the rule:
 *   ✗  always wrong by the rules (exit code 1)
 *   ⚠  wrong unless docs/build-kit/RULES-ADJUSTMENTS.md allows it, or a person must look
 *   ·  allowed: an RA-n entry in RULES-ADJUSTMENTS.md names this rule and this file (not counted)
 *
 * A pattern check, not a judge: it does not know what Figma shows, whether a name is a good
 * pattern name, or whether an empty field renders nothing. Those stay with the checker agent.
 * A line that is right for a reason the script cannot see: end it with `// rules-ok: <why>`
 * (`/* rules-ok: <why> *\/` in CSS) and it is skipped, and listed at the end so a person sees it.
 *
 * MASTER COPY: tools/code-rules.ts in the Flux kit. /flux:update copies it to scripts/; edit the
 * master, or the change is lost and never reaches other projects.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

type Finding = { level: '✗' | '⚠'; line: number; rule: string; what: string }

const DEFAULT_TARGETS = ['src/blocks', 'src/components', 'src/app/(frontend)']
// Files that are the rule's own home: the image and link components set what others may not.
const OWN_RULES = /(SiteImage|SiteLink|RichText|Heading|Prose)\.tsx$/
// Rules B 6: the only arbitrary values allowed (overlays, exact motion timing).
const ALLOWED_ARBITRARY =
  /^(?:[a-z0-9-]+:)*(?:bg-\[(?:linear-gradient|radial-gradient|lightgray)|duration-\[|delay-\[|ease-\[)/

function listFiles(target: string): string[] {
  if (!existsSync(target)) return []
  if (statSync(target).isFile()) return [target]
  return readdirSync(target, { withFileTypes: true }).flatMap((entry) => {
    // src/components/admin is the CMS's own screens: the front-end rules do not apply there.
    if (entry.name === 'node_modules' || entry.name === 'admin' || entry.name.startsWith('.'))
      return []
    const path = join(target, entry.name)
    if (entry.isDirectory()) return listFiles(path)
    return /\.(tsx?|css)$/.test(entry.name) && !/\.d\.ts$/.test(entry.name) ? [path] : []
  })
}

const lineOf = (source: string, index: number) => source.slice(0, index).split('\n').length

/** The opening tag that starts at `start` (`<a …>`), with `{…}` and strings skipped over. */
function openingTag(source: string, start: number): string {
  let depth = 0
  let quote = ''
  for (let i = start; i < source.length; i++) {
    const c = source[i]
    if (quote) {
      if (c === quote) quote = ''
    } else if (c === '"' || c === "'" || c === '`') quote = c
    else if (c === '{') depth++
    else if (c === '}') depth--
    else if (c === '>' && depth === 0) return source.slice(start, i + 1)
  }
  return source.slice(start)
}

/** The `{ … }` object around `index`, found by walking back to its opening brace. */
function enclosingObject(source: string, index: number): { text: string; start: number } {
  let depth = 0
  let start = index
  for (; start >= 0; start--) {
    if (source[start] === '}') depth++
    else if (source[start] === '{') {
      if (depth === 0) break
      depth--
    }
  }
  depth = 0
  let end = start
  for (; end < source.length; end++) {
    if (source[end] === '{') depth++
    else if (source[end] === '}' && --depth === 0) break
  }
  return { text: source.slice(start, end + 1), start }
}

/** The object's own level only: what sits inside a nested `fields: [ … ]` belongs to other fields. */
function withoutNestedFields(objectText: string): string {
  const at = objectText.search(/\bfields\s*:\s*\[/)
  if (at < 0) return objectText
  let depth = 0
  for (let i = objectText.indexOf('[', at); i < objectText.length; i++) {
    if (objectText[i] === '[') depth++
    else if (objectText[i] === ']' && --depth === 0)
      return objectText.slice(0, at) + objectText.slice(i + 1)
  }
  return objectText
}

function checkTsx(path: string, source: string): Finding[] {
  const found: Finding[] = []
  const add = (level: Finding['level'], index: number, rule: string, what: string) =>
    found.push({ level, line: lineOf(source, index), rule, what })
  const each = (pattern: RegExp, fn: (match: RegExpExecArray) => void) => {
    for (const match of source.matchAll(pattern)) fn(match as RegExpExecArray)
  }
  const own = OWN_RULES.test(path)

  if (!own) {
    each(/\bstyle=\{\{/g, (m) =>
      add('✗', m.index, 'Rules A 2', 'inline style={{…}}: use Tailwind classes'),
    )
    each(/<img\b/g, (m) => add('✗', m.index, 'Rules A 6', 'raw <img>: use <SiteImage>'))
    each(/from ['"]next\/image['"]/g, (m) =>
      add('✗', m.index, 'Rules A 6', 'next/image: use <SiteImage>'),
    )
    each(/<h[1-6]\b/g, (m) =>
      add('✗', m.index, 'Rules A 7', `raw ${m[0]}>: use <Heading level={n}>`),
    )
    each(/<p\s+className=/g, (m) =>
      add('✗', m.index, 'Rules A 8', 'class on <p>: put it on <Prose>'),
    )
    each(/<a\s/g, (m) => {
      const tag = openingTag(source, m.index)
      const missing = ['href', 'role', 'target', 'aria-label'].filter(
        (attr) => !new RegExp(`\\b${attr}=`).test(tag) && !/\{\.\.\./.test(tag),
      )
      if (missing.length) add('✗', m.index, 'Rules A 3', `<a> without ${missing.join(', ')}`)
      if (/target=["']_blank["']/.test(tag) && !/noopener noreferrer/.test(tag))
        add('✗', m.index, 'Rules A 3', '<a target="_blank"> without rel="noopener noreferrer"')
    })
    each(/<button\b/g, (m) => {
      const tag = openingTag(source, m.index)
      if (/\{\.\.\./.test(tag)) return
      const missing = ['type', 'aria-label'].filter((attr) => !new RegExp(`\\b${attr}=`).test(tag))
      // A button with visible text needs no aria-label by WCAG, but the guide asks for it always.
      if (missing.length) add('✗', m.index, 'Rules A 4', `<button> without ${missing.join(', ')}`)
    })
  }

  each(/<section\b/g, (m) => {
    const tag = openingTag(source, m.index)
    if (!/className=/.test(tag))
      return add('✗', m.index, 'Rules A 5', '<section> without className')
    const missing = [
      [/\bpt-/, 'pt-*'],
      [/\bpb-/, 'pb-*'],
      [/\bbg-/, 'bg-*'],
      [/\bcn\(/, 'cn(…, className)'],
    ]
      .filter(([pattern]) => !(pattern as RegExp).test(tag))
      .map(([, label]) => label)
    if (missing.length)
      add('⚠', m.index, 'Rules A 5', `<section> without ${missing.join(', ')} in its own tag`)
  })
  if (/^\s*['"]use client['"]/.test(source) && /<section\b/.test(source))
    add(
      '⚠',
      0,
      'code checker: Next.js',
      "'use client' on a whole section: move the part that reacts to its own file",
    )

  // Class names: every token inside a string, so `items[0]` in code is not read as a class.
  each(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g, (m) => {
    for (const token of m[2].split(/\s+/)) {
      const at = m.index + 1 + m[2].indexOf(token)
      if (/^(?:[a-z0-9-]+:)*-?[a-z][a-z0-9-]*-\[[^\]]+\](?:\/\d+)?$/.test(token)) {
        if (!ALLOWED_ARBITRARY.test(token))
          add('✗', at, 'Rules B 6', `arbitrary value ${token}: add a token to @theme`)
      } else if (/^(?:[a-z0-9-]+:)*(?:min-)?[hw]-(?:0|\d+\/\d+)$/.test(token)) {
        // min-w-0 and w-1/2 are a reset and a share of the row, not a fixed size.
      } else if (/^(?:[a-z0-9-]+:)*(?:min-)?h-\d/.test(token))
        add('⚠', at, 'Rules B 7', `fixed height ${token}`)
      else if (/^(?:[a-z0-9-]+:)*(?:min-)?w-\d/.test(token))
        add('⚠', at, 'Rules B 8', `fixed width ${token}`)
      else if (/^(?:[a-z0-9-]+:)*(?:bg|text|border|ring)-opacity-\d/.test(token))
        add('✗', at, 'Rules B 17', `${token}: Tailwind v4 writes bg-black/50`)
    }
  })

  each(/\bgenerateStaticParams\b|export const revalidate\b|['"]force-static['"]/g, (m) =>
    add('✗', m.index, 'code checker: Next.js', `${m[0]}: pages are not built ahead`),
  )
  if (/src\/components\//.test(path)) {
    each(/\bpayload\.find(?:ByID|Global)?\(|from ['"]payload['"]/g, (m) => {
      if (/import type/.test(source.slice(source.lastIndexOf('\n', m.index) + 1, m.index))) return
      add(
        '✗',
        m.index,
        'code checker: Next.js',
        'Payload used in a component: read through src/lib/read.ts',
      )
    })
  }
  if (!/src\/proxy\.ts$/.test(path))
    each(/['"]Cache-Control['"]/gi, (m) =>
      add('✗', m.index, 'code checker: Next.js', 'Cache-Control outside src/proxy.ts'),
    )
  return found
}

function checkBlock(source: string): Finding[] {
  const found: Finding[] = []
  // Every field: an object with both a name and a type at its own level.
  for (const match of source.matchAll(/\bname:\s*['"]([\w-]+)['"]/g)) {
    const { text, start } = enclosingObject(source, match.index as number)
    const own = withoutNestedFields(text)
    const type = own.match(/\btype:\s*['"](\w+)['"]/)?.[1]
    if (!type) continue
    const line = lineOf(source, start)
    if (!/\bdescription\s*:/.test(own))
      found.push({
        level: '✗',
        line,
        rule: 'code checker: Payload',
        what: `field "${match[1]}" has no admin.description`,
      })
    if (type === 'array') {
      const missing = ['maxRows', 'labels', 'initCollapsed'].filter(
        (key) => !new RegExp(`\\b${key}\\s*:`).test(own),
      )
      if (missing.length)
        found.push({
          level: '✗',
          line,
          rule: 'code checker: Payload',
          what: `array "${match[1]}" without ${missing.join(', ')}`,
        })
    }
  }
  return found
}

function checkCss(source: string): Finding[] {
  const found: Finding[] = []
  const rules: [RegExp, string, string][] = [
    [/@media\b/g, 'Rules B 4', '@media: use the max-* / min-* prefixes from @theme'],
    [/@layer\b/g, 'Rules B 16', '@layer block'],
    [/:root\b/g, 'Rules B 15', 'CSS variables in :root: only @theme holds them'],
  ]
  for (const [pattern, rule, what] of rules)
    for (const match of source.matchAll(pattern))
      found.push({ level: '✗', line: lineOf(source, match.index as number), rule, what })
  return found
}

/**
 * The agreed exceptions: each `| RA-n | date | rule | … |` row of RULES-ADJUSTMENTS.md, as the rules
 * it names ("Rules B 7 and 8" → B 7, B 8) and the row's whole text, where the files are named.
 */
function adjustments(): { id: string; rules: string[]; text: string }[] {
  const file = 'docs/build-kit/RULES-ADJUSTMENTS.md'
  if (!existsSync(file)) return []
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((row) => /^\|\s*RA-\d+/.test(row) && !/Withdrawn/i.test(row))
    .map((row) => {
      const cells = row.split('|').map((cell) => cell.trim())
      const rules: string[] = []
      let group = ''
      for (const word of (cells[3] ?? '').split(':')[0].split(/[\s,]+/)) {
        if (/^[A-E]$/.test(word)) group = word
        else if (group && /^\d+$/.test(word)) rules.push(`Rules ${group} ${word}`)
      }
      return { id: cells[1], rules, text: row }
    })
}

// ---------------------------------------------------------------------------------------------

const targets = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
if (process.argv.includes('--help')) {
  console.log(
    'pnpm code:rules [files or folders…]   (default: src/blocks, src/components, src/app/(frontend))',
  )
  process.exit(0)
}
const files = [...new Set((targets.length ? targets : DEFAULT_TARGETS).flatMap(listFiles))].sort()
if (!files.length) {
  console.error('✗ no .ts, .tsx or .css file found in what was given')
  process.exit(1)
}

const allowed = adjustments()
let errors = 0
let warnings = 0
let excused = 0
const skipped: string[] = []
for (const file of files) {
  const source = readFileSync(file, 'utf8')
  const lines = source.split('\n')
  let found: Finding[] = []
  if (file.endsWith('.css')) found = checkCss(source)
  else {
    if (file.endsWith('.tsx')) found = checkTsx(file, source)
    else if (/src\/blocks\/(?!pageBlocks)/.test(file)) found = checkBlock(source)
    else found = checkTsx(file, source).filter((f) => f.rule.startsWith('code checker'))
  }
  const shown = found
    .filter((finding) => {
      const text = lines[finding.line - 1] ?? ''
      if (!/rules-ok:/.test(text)) return true
      skipped.push(`${relative('.', file)}:${finding.line}  ${text.trim().slice(-90)}`)
      return false
    })
    .sort((a, b) => a.line - b.line)
  if (!shown.length) continue
  console.log(`\n${relative('.', file)}`)
  const base = file.split('/').pop() as string
  for (const finding of shown) {
    const entry = allowed.find((a) => a.rules.includes(finding.rule) && a.text.includes(base))
    const mark = entry ? '·' : finding.level
    console.log(
      `  ${mark} ${String(finding.line).padStart(4)}  ${finding.rule}: ${finding.what}${entry ? `  (allowed: ${entry.id})` : ''}`,
    )
    if (entry) excused++
    else if (finding.level === '✗') errors++
    else warnings++
  }
}

if (skipped.length) {
  console.log(`\nSkipped by a rules-ok note (${skipped.length}):`)
  for (const line of [...new Set(skipped)]) console.log(`  ${line}`)
}
console.log(
  `\n${files.length} file(s): ${errors} ✗, ${warnings} ⚠, ${excused} allowed by RULES-ADJUSTMENTS.md.` +
    (warnings
      ? ' Each ⚠ is right only if an RA-n entry allows it: none names this rule and file yet.'
      : '') +
    (errors + warnings === 0
      ? ' Nothing found by the patterns; what they cannot see is still the checker’s.'
      : ''),
)
process.exit(errors ? 1 : 0)
