/**
 * figma:compare: compares Figma's numbers for a section with the site's, value by value, and says
 * which differ (COMPONENT-GUIDE Step 8b, "measure, do not only look").
 *
 *   pnpm figma:compare .visual/figma/split-panel-1440.json .visual/home/split-panel-1440.json
 *
 * The first file is Figma's: what `tools/figma-dump.js` (in the Flux kit) returns when an agent runs
 * it in Figma with `use_figma`, saved unchanged. The second is the site's: what
 * `pnpm visual:shoot <path> --selector "<class>" --widths <the Figma width>` wrote.
 * Both must be the same width: a design can only be matched at the width it was drawn.
 *
 * Prints one line for each thing in Figma:
 *   ✓  found on the site and every value matches
 *   ✗  a value differs: Figma's and the site's, side by side (exit code 1)
 *   ⚠  could not be judged by numbers: a person or a checker looks (not found, a fallback font…)
 *
 * What is compared, and how closely (the design checker's table):
 *   place and size (x, y, w, h)                 within 1px
 *   font size, line height, weight, case        exactly
 *   letter spacing                              within 0.1px
 *   colour, fill, opacity                       exactly
 *   font family                                 the same family
 *
 * What it cannot see: the crop of a photo, an overlay's look, hover and open states, whether it
 * feels right. Those stay with the screenshots and the checker.
 *
 * MASTER COPY: tools/figma-compare.ts in the Flux kit. /flux:update copies it to scripts/; edit the
 * master, or the change is lost and never reaches other projects.
 */
import { existsSync, readFileSync } from 'node:fs'

type Item = {
  kind: string
  id?: string
  name?: string
  label?: string
  text?: string
  x: number
  y: number
  w: number
  h: number
  font?: string
  fontSize?: number
  fontWeight?: string
  lineHeight?: number | string
  letterSpacing?: number
  textTransform?: string
  fontLoaded?: boolean
  lines?: number
  color?: string
  fill?: string
  opacity?: number
  radius?: string
  align?: string
}
type Dump = { width: number; box: { w: number; h: number }; items: Item[] }

const [figmaPath, sitePath] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
if (!figmaPath || !sitePath || process.argv.includes('--help')) {
  console.log(
    'pnpm figma:compare <figma json> <site json>   (see the top of scripts/figma-compare.ts)',
  )
  process.exit(figmaPath && sitePath ? 0 : 1)
}
const load = (path: string): Dump => {
  if (!existsSync(path)) {
    console.error(`✗ no file ${path}`)
    process.exit(1)
  }
  return JSON.parse(readFileSync(path, 'utf8'))
}
const figma = load(figmaPath)
const site = load(sitePath)
if (Math.abs(figma.width - site.width) > 1) {
  console.error(
    `✗ different widths: Figma ${figma.width}, site ${site.width}. Shoot the site with --widths ${figma.width}.`,
  )
  process.exit(1)
}

const words = (text = '') => text.toLowerCase().replace(/\s+/g, ' ').trim()
const short = (text = '') => (text.length > 34 ? `${text.slice(0, 33)}…` : text)
const overlap = (a: Item, b: Item) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  if (w <= 0 || h <= 0) return 0
  return (w * h) / (a.w * a.h + b.w * b.h - w * h) // shared area ÷ total area
}

let errors = 0
let warnings = 0
let fine = 0
const used = new Set<Item>()
const standIns = new Set<string>()
const report = (mark: string, what: string, details: string[] = []) => {
  console.log(`${mark} ${what}`)
  for (const line of details) console.log(`      ${line}`)
  if (mark === '✗') errors++
  else if (mark === '⚠') warnings++
  else fine++
}
/** One line for a value that differs, or nothing when it is within `tolerance`. */
const differ = (name: string, f: unknown, s: unknown, tolerance = 0): string[] => {
  if (f === undefined || f === null) return []
  if (typeof f === 'number' && typeof s === 'number')
    return Math.abs(f - s) <= tolerance + 0.05
      ? []
      : [`${name}: Figma ${f}, site ${s} (${s > f ? '+' : ''}${Math.round((s - f) * 10) / 10})`]
  return words(String(f)) === words(String(s ?? ''))
    ? []
    : [`${name}: Figma ${f}, site ${s ?? 'none'}`]
}
/** Colours as "#rrggbb" or "#rrggbb 60%". A see-through colour read back from the browser can be one step off. */
const differColour = (name: string, f?: string, s?: string): string[] => {
  if (!f) return []
  const parts = (value = '') => {
    const [code = '', opacity = '100%'] = value.split(' ')
    return { rgb: [1, 3, 5].map((at) => Number.parseInt(code.slice(at, at + 2), 16)), opacity }
  }
  const a = parts(f)
  const b = parts(s)
  const close = a.rgb.every(
    (channel, at) => Math.abs(channel - b.rgb[at]) <= (a.opacity === '100%' ? 0 : 2),
  )
  return close && a.opacity === b.opacity ? [] : [`${name}: Figma ${f}, site ${s ?? 'none'}`]
}

// The section itself.
report(
  Math.abs(figma.box.h - site.box.h) <= 1 ? '✓' : '✗',
  `section height: Figma ${figma.box.h}, site ${site.box.h}`,
)

const siteTexts = site.items.filter((item) => item.text)
for (const f of figma.items) {
  if (f.kind === 'text') {
    const wanted = words(f.text)
    // The same words; else the site text that is one paragraph of Figma's (Figma often keeps several
    // paragraphs in one layer, the site one element for each).
    let s = siteTexts.find((item) => !used.has(item) && words(item.text) === wanted)
    let part = false
    if (!s) {
      s = siteTexts
        .filter(
          (item) =>
            !used.has(item) && words(item.text).length > 3 && wanted.includes(words(item.text)),
        )
        .sort((a, b) => words(b.text).length - words(a.text).length)[0]
      part = Boolean(s)
    }
    const title = `text "${short(f.text?.replace(/\s+/g, ' '))}"`
    if (!s) {
      report(
        '⚠',
        `${title}: these words are not on the site (other content, or split differently)`,
        [`Figma: x ${f.x}, y ${f.y}, ${f.fontSize}px ${f.font}`],
      )
      continue
    }
    used.add(s)
    const sameFont = words(f.font) === words(s.font) && s.fontLoaded !== false
    if (s.fontLoaded === false) standIns.add(s.font ?? '')
    // The site element holds space around its words (a button, a link with padding): its box is
    // not the text's box, so only the middle of the two can be compared.
    const lineBox = typeof s.lineHeight === 'number' ? s.lineHeight * (s.lines ?? 1) : s.h
    const padded = s.kind === 'button' || s.kind === 'link' || s.h > lineBox + 1.5
    const lineHeight =
      f.lineHeight === 'auto' ? [] : differ('line height', f.lineHeight, s.lineHeight)
    const lines = [
      ...differ('font', f.font, s.font),
      ...differ('font size', f.fontSize, s.fontSize),
      ...differ('weight', f.fontWeight, s.fontWeight),
      ...(padded ? [] : lineHeight),
      ...differ('letter spacing', f.letterSpacing, s.letterSpacing, 0.1),
      ...differ('case', f.textTransform ?? 'none', s.textTransform ?? 'none'),
      ...differColour('colour', f.color, s.color),
      ...(padded
        ? differ('middle (y)', f.y + f.h / 2, s.y + s.h / 2, 1)
        : differ('y', f.y, s.y, 1)),
    ]
    // A text's box on the site is as wide as its column, in Figma often as wide as its words: x and
    // width say something only when the text is not centred and the boxes are alike.
    const soft: string[] = []
    if (padded)
      soft.push(
        ...lineHeight.map((line) => `${line} (one line in a taller box: only its middle shows)`),
      )
    if (!part && !padded) {
      const height = differ('height', f.h, s.h, 1)
      // Another font breaks lines elsewhere, so a height difference then proves nothing yet.
      if (sameFont) lines.push(...height)
      else
        soft.push(
          ...height.map((line) => `${line} (not judged: the font differs or is a stand-in)`),
        )
      if (f.align !== 'CENTER' && f.align !== 'RIGHT') soft.push(...differ('x', f.x, s.x, 1))
    }
    if (lines.length) report('✗', title, [...lines, ...soft])
    else if (soft.length) report('⚠', title, soft)
    else
      report(
        '✓',
        `${title}${part ? ' (one paragraph of a longer Figma text: style and y only)' : ''}`,
      )
    continue
  }

  // Photos, videos, fills, drawings and outlined boxes: the site element that covers the same place.
  const kinds =
    f.kind === 'image' || f.kind === 'video'
      ? ['image', 'video']
      : f.kind === 'icon'
        ? ['icon', 'image', 'fill']
        : ['fill', 'button', 'link', 'image']
  const best = site.items
    .filter((item) => !used.has(item) && kinds.includes(item.kind))
    .map((item) => ({ item, share: overlap(f, item) }))
    .sort((a, b) => b.share - a.share)[0]
  const title = `${f.kind} "${short(f.name)}" (${f.id})`
  if (!best || best.share < 0.5) {
    // A fill as large as the section is the section's own background: compared with the section.
    report('⚠', `${title}: nothing on the site covers this place`, [
      `Figma: x ${f.x}, y ${f.y}, ${f.w} × ${f.h}${f.fill ? `, ${f.fill}` : ''}`,
    ])
    continue
  }
  const s = best.item
  used.add(s)
  const lines = [
    ...differ('x', f.x, s.x, 1),
    ...differ('y', f.y, s.y, 1),
    ...differ('width', f.w, s.w, 1),
    ...differ('height', f.h, s.h, 1),
    ...(f.kind === 'fill' ? differColour('fill', f.fill, s.fill) : []),
    ...differ('corners', f.radius, s.radius ?? '0px'),
    ...differ('opacity', f.opacity, s.opacity ?? 1),
  ]
  report(lines.length ? '✗' : '✓', `${title} ↔ ${short(s.label)}`, lines)
}

if (standIns.size)
  console.log(
    `\n⚠ The site draws ${[...standIns].join(', ')} with a stand-in font (its file is not loaded): the width of` +
      ' those texts, where their lines break, and the place of what sits beside them can be a few px off until the font files are there.',
  )
console.log(
  `\n${figma.items.length + 1} things in Figma at ${figma.width}: ${fine} ✓, ${errors} ✗, ${warnings} ⚠.` +
    (warnings ? ' Each ⚠ needs a look: the numbers alone cannot say.' : ''),
)
process.exit(errors ? 1 : 0)
