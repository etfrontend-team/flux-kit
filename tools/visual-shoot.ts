/**
 * visual:shoot: screenshots and measurements of a page, or of one section, at the widths the build
 * guide checks (COMPONENT-GUIDE Step 8b and §3c).
 *
 *   pnpm visual:shoot /stay --selector ".hero-split"                # the Figma widths (pages/INDEX.md)
 *   pnpm visual:shoot /stay --selector ".hero-split" --widths 1440,393
 *   pnpm visual:shoot / --selector ".feature-tabs" --nth 2          # the second match on the page
 *   pnpm visual:shoot /stay --all                                   # whole page, every §3c width
 *   pnpm visual:shoot / --selector ".hero" --measure                # also print the measurements
 *
 * Writes to .visual/<slug>/ (git-ignored), for each width:
 *   <name>-<width>.png   the screenshot
 *   <name>-<width>.json  position and size of every text, image, icon, button and coloured fill
 *                        (backgrounds, overlays), relative to the section's top-left; for text its
 *                        font, size, line height, weight, colour and letter spacing; for fills
 *                        their colour, gradient and opacity; and the section's padding and gap to
 *                        the sections above and below. Compare them with Figma's numbers
 *                        (Step 8b, "measure, do not only look"): `pnpm figma:compare` does it
 * and prints:
 *   ⚠ line height   text inheriting Tailwind's 1.5 or using `normal` (COMPONENT-GUIDE §2b)
 *   ✗ sideways scroll, naming the elements that stick out (exit code 1)
 *   ✗ JavaScript errors and broken images on the page (exit code 1)
 *   ✗ accessibility (WCAG 2.1 AA, axe-core) inside the section, with --a11y (exit code 1)
 *
 * Animations are off (prefers-reduced-motion: reduce) unless --motion is passed. Needs the site
 * running (`pnpm dev`, or `pnpm preview` with --base) and Playwright's Chromium, installed once
 * per computer with `pnpm exec playwright install chromium`.
 *
 * MASTER COPY: tools/visual-shoot.ts in the Flux kit. /flux:update copies it to scripts/; edit the
 * master, or the change is lost and never reaches other projects.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

import AxeBuilder from '@axe-core/playwright'
import { type Browser, chromium, type Page } from '@playwright/test'

/** COMPONENT-GUIDE §3c: every width a page is checked at. */
/** How many widths are shot at the same time. */
const SIDE_BY_SIDE = 3
const ALL_WIDTHS = [320, 375, 393, 430, 768, 834, 1024, 1280, 1366, 1440, 1536, 1920, 2560]
const FALLBACK_FIGMA_WIDTHS = [1440, 393]
const PAGE_INDEX = 'docs/build-kit/pages/INDEX.md'

const HELP = `
pnpm visual:shoot <path> [options]

  <path>              page to shoot, e.g. / or /stay
  --selector <css>    shoot one section, e.g. ".hero-split" (default: the whole page)
  --nth <n>           which match of --selector, counting from 1 (default 1)
  --widths <a,b,…>    widths to shoot (default: the Figma widths in ${PAGE_INDEX})
  --all               every §3c width: ${ALL_WIDTHS.join(', ')} (+ the Figma widths)
  --motion            keep animations on (default: reduced motion, the settled layout)
  --measure           print the measurements table (always saved to the .json file)
  --a11y              accessibility check (WCAG 2.1 AA) of the section, or page, at each width
  --base <url>        site to shoot (default http://localhost:3000; pnpm preview: http://localhost:8787)
  --height <px>       viewport height (default 852 below 768 wide, 1112 below 1024, else 900)
  --out <dir>         output folder (default .visual)
  --help              this text

Exit code 1 when the page scrolls sideways at any width, the section is missing, the page does
not answer 200, it logs a JavaScript error, an image is broken, or --a11y finds a violation.
`

const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    selector: { type: 'string' },
    nth: { type: 'string', default: '1' },
    widths: { type: 'string' },
    all: { type: 'boolean', default: false },
    motion: { type: 'boolean', default: false },
    measure: { type: 'boolean', default: false },
    a11y: { type: 'boolean', default: false },
    base: { type: 'string', default: process.env.VISUAL_BASE_URL ?? 'http://localhost:3000' },
    height: { type: 'string' },
    out: { type: 'string', default: '.visual' },
    help: { type: 'boolean', default: false },
  },
})

if (args.help || positionals.length !== 1) {
  console.log(HELP)
  process.exit(args.help ? 0 : 1)
}

const path = positionals[0].startsWith('/') ? positionals[0] : `/${positionals[0]}`
const nth = Number(args.nth)
if (!Number.isInteger(nth) || nth < 1) fail('--nth counts from 1')

/** The Figma frame widths `/flux:setup` wrote into the page map ("Widths: desktop 1440, phone 440."). */
function figmaWidths(): number[] {
  if (!existsSync(PAGE_INDEX)) return FALLBACK_FIGMA_WIDTHS
  const line = readFileSync(PAGE_INDEX, 'utf8').match(/^.*Widths:([^\n]*)/m)?.[1] ?? ''
  const found = [...line.matchAll(/\b(\d{3,4})\b/g)].map((m) => Number(m[1]))
  return found.length ? found : FALLBACK_FIGMA_WIDTHS
}

function parseWidths(): number[] {
  if (args.widths) {
    const list = args.widths.split(',').map((w) => Number(w.trim()))
    if (list.some((w) => !Number.isInteger(w) || w < 200 || w > 4000))
      fail(`bad --widths: ${args.widths}`)
    return list
  }
  if (args.all) return [...new Set([...ALL_WIDTHS, ...figmaWidths()])].sort((a, b) => a - b)
  return figmaWidths()
}

/** Phone, tablet and desktop heights: they matter for full-height heroes (`h-svh`). */
function viewportHeight(width: number): number {
  if (args.height) return Number(args.height)
  if (width < 768) return 852
  if (width < 1024) return 1112
  return 900
}

const widths = parseWidths()
const slug =
  path
    .split(/[?#]/)[0]
    .replace(/^\/+|\/+$/g, '')
    .replace(/\//g, '-') || 'home'
const name = args.selector
  ? `${
      args.selector
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase()
        .slice(0, 40) || 'section'
    }${nth > 1 ? `-${nth}` : ''}`
  : 'page'
const outDir = join(args.out, slug)
const url = new URL(path, args.base).toString()

function fail(message: string): never {
  console.error(`✗ ${message}`)
  process.exit(1)
}

// ---------------------------------------------------------------------------------------------
// What runs in the browser. Kept self-contained: Playwright serialises the function's source.

type Item = {
  kind: string
  label: string
  /** The words of a text, whole (the label holds only the first 32 letters). `pnpm figma:compare` matches on them. */
  text?: string
  /** False when the browser draws a stand-in: the font's file is not loaded. */
  fontLoaded?: boolean
  x: number
  y: number
  w: number
  h: number
  font?: string
  fontSize?: number
  lineHeight?: number | 'normal'
  fontWeight?: string
  lines?: number
  color?: string
  letterSpacing?: number
  textTransform?: string
  fill?: string
  gradient?: string
  opacity?: number
  radius?: string
}
type Spacing = {
  paddingTop: number
  paddingBottom: number
  marginTop: number
  marginBottom: number
  /** Space between this section and the one above / below it (null when there is none). */
  gapAbove: number | null
  gapBelow: number | null
}
type LineHeightWarning = { label: string; fontSize: number; lineHeight: string; problem: string }
type Offender = { label: string; right: number; inTarget: boolean }
type Inspection = {
  found: number
  box: { x: number; y: number; w: number; h: number }
  spacing: Spacing | null
  items: Item[]
  lineHeight: LineHeightWarning[]
  scrollWidth: number
  clientWidth: number
  offenders: Offender[]
}

async function inspect(
  page: Page,
  selector: string | undefined,
  index: number,
): Promise<Inspection> {
  return page.evaluate(
    ({ selector, index }) => {
      const matches = selector ? [...document.querySelectorAll(selector)] : [document.body]
      const target = matches[index] as HTMLElement | undefined
      const doc = document.documentElement
      const result: Inspection = {
        found: matches.length,
        box: { x: 0, y: 0, w: 0, h: 0 },
        spacing: null,
        items: [],
        lineHeight: [],
        scrollWidth: doc.scrollWidth,
        clientWidth: doc.clientWidth,
        offenders: [],
      }
      if (!target) return result

      const r1 = (n: number) => Math.round(n * 10) / 10
      const describe = (el: Element) => {
        const id = el.id ? `#${el.id}` : ''
        const cls =
          typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2) : []
        const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 32)
        return `${el.tagName.toLowerCase()}${id}${cls.length && cls[0] ? `.${cls.join('.')}` : ''}${text ? ` "${text}"` : ''}`
      }
      const visible = (el: Element, rect: DOMRect) => {
        const cs = getComputedStyle(el)
        // > 1px: screen-reader-only text (`sr-only`, 1 × 1px) is not part of the design.
        return (
          rect.width > 1 && rect.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none'
        )
      }
      const hasOwnText = (el: Element) =>
        [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim() !== '')
      const loadedFamilies = new Set(
        [...document.fonts]
          .filter((f) => f.status === 'loaded')
          .map((f) => f.family.replace(/["']/g, '')),
      )

      const top = target.getBoundingClientRect()
      result.box = {
        x: r1(top.left + scrollX),
        y: r1(top.top + scrollY),
        w: r1(top.width),
        h: r1(top.height),
      }

      // Any CSS colour (rgb, oklch, color-mix…) as Figma writes it: #rrggbb, plus opacity if < 100%.
      const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const hex = (cssColor: string) => {
        canvas.clearRect(0, 0, 1, 1)
        canvas.fillStyle = cssColor
        canvas.fillRect(0, 0, 1, 1)
        const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data
        const code = `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`
        return a === 255 ? code : `${code} ${Math.round((a / 255) * 100)}%`
      }
      const transparent = (c: string) => c === 'transparent' || /rgba\(.*,\s*0\)$/.test(c)
      const px = (v: string) => r1(Number.parseFloat(v) || 0)

      // Space around the section: its own padding, and the gap to the sections above and below.
      if (selector) {
        const cs = getComputedStyle(target)
        const sibling = (dir: 'previousElementSibling' | 'nextElementSibling') => {
          for (let el = target[dir]; el; el = el[dir]) {
            const r = el.getBoundingClientRect()
            if (r.height > 1) return r
          }
          return null
        }
        const above = sibling('previousElementSibling')
        const below = sibling('nextElementSibling')
        result.spacing = {
          paddingTop: px(cs.paddingTop),
          paddingBottom: px(cs.paddingBottom),
          marginTop: px(cs.marginTop),
          marginBottom: px(cs.marginBottom),
          gapAbove: above ? r1(top.top - above.bottom) : null,
          gapBelow: below ? r1(below.top - top.bottom) : null,
        }
      }

      // Every text, image, icon, button, link and coloured fill (backgrounds, overlays) in the
      // target, relative to its top-left corner.
      const seenWarnings = new Set<string>()
      for (const el of [target, ...target.querySelectorAll('*')]) {
        const tag = el.tagName.toLowerCase()
        const text = hasOwnText(el)
        let kind = ''
        if (tag === 'img' || tag === 'picture') kind = 'image'
        else if (tag === 'video' || tag === 'iframe') kind = 'video'
        else if (tag === 'svg') kind = 'icon'
        else if (tag === 'button' || el.getAttribute('role') === 'button') kind = 'button'
        else if (tag === 'a') kind = 'link'
        else if (tag === 'input' || tag === 'textarea' || tag === 'select') kind = 'field'
        else if (tag === 'hr') kind = 'divider'
        else if (text) kind = 'text'
        const cs = getComputedStyle(el)
        const hasFill = !transparent(cs.backgroundColor) || cs.backgroundImage.includes('gradient')
        if (!kind && hasFill) kind = 'fill'
        if (!kind || (tag === 'picture' && el.querySelector('img'))) continue
        if (el.closest('svg') && tag !== 'svg') continue

        const rect = el.getBoundingClientRect()
        if (!visible(el, rect)) continue
        const item: Item = {
          kind,
          label: describe(el),
          x: r1(rect.left - top.left),
          y: r1(rect.top - top.top),
          w: r1(rect.width),
          h: r1(rect.height),
        }
        if (hasFill) {
          if (!transparent(cs.backgroundColor)) item.fill = hex(cs.backgroundColor)
          if (cs.backgroundImage.includes('gradient'))
            item.gradient = cs.backgroundImage.slice(0, 240)
        }
        if (Number(cs.opacity) < 1) item.opacity = Number(cs.opacity)
        if (cs.borderRadius !== '0px') item.radius = cs.borderRadius

        if (text) {
          const fontSize = Number.parseFloat(cs.fontSize)
          const family = cs.fontFamily.split(',')[0].trim().replace(/["']/g, '')
          const lineHeight =
            cs.lineHeight === 'normal' ? 'normal' : r1(Number.parseFloat(cs.lineHeight))
          Object.assign(item, {
            text: ((el as HTMLElement).innerText ?? el.textContent ?? '')
              .trim()
              .replace(/\s+/g, ' ')
              .slice(0, 400),
            font: family,
            fontLoaded: loadedFamilies.has(family),
            fontSize,
            lineHeight,
            fontWeight: cs.fontWeight,
            color: hex(cs.color),
            letterSpacing: cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing),
            textTransform: cs.textTransform === 'none' ? undefined : cs.textTransform,
            lines:
              lineHeight === 'normal'
                ? undefined
                : Math.max(1, Math.round(rect.height / lineHeight)),
          })

          // COMPONENT-GUIDE §2b "Line height": the two causes of text 2–8px off Figma's height.
          let problem = ''
          if (lineHeight === 'normal') {
            problem = loadedFamilies.has(family)
              ? '`normal`: Figma "Auto" is not CSS normal. Set leading-<px> from get_metadata'
              : `\`normal\` on a fallback font (${family} is not loaded). Set leading-<px> from get_metadata`
          } else if (Math.abs(lineHeight - fontSize * 1.5) < 0.1) {
            problem =
              "1.5 × font size: probably inherits Tailwind's default. Set leading-* (or note why Figma uses 150%)"
          }
          const key = `${problem}|${item.label}`
          if (problem && !seenWarnings.has(key)) {
            seenWarnings.add(key)
            result.lineHeight.push({
              label: item.label,
              fontSize,
              lineHeight: String(lineHeight),
              problem,
            })
          }
        }
        result.items.push(item)
      }
      result.items.sort((a, b) => a.y - b.y || a.x - b.x)

      // Sideways scroll: elements whose right edge passes the screen and that no ancestor clips.
      if (doc.scrollWidth > doc.clientWidth + 1) {
        const clipped = (el: Element) => {
          for (let p = el.parentElement; p && p !== doc; p = p.parentElement) {
            const o = getComputedStyle(p).overflowX
            if (o === 'hidden' || o === 'clip' || o === 'auto' || o === 'scroll') return true
          }
          return false
        }
        const outside = [...document.body.querySelectorAll('*')].filter((el) => {
          const rect = el.getBoundingClientRect()
          return rect.width > 0 && rect.right + scrollX > doc.clientWidth + 1 && !clipped(el)
        })
        // Report the outermost offenders only: their children stick out because they do.
        result.offenders = outside
          .filter((el) => !outside.includes(el.parentElement))
          .slice(0, 8)
          .map((el) => ({
            label: describe(el),
            right: r1(el.getBoundingClientRect().right + scrollX),
            inTarget: target.contains(el),
          }))
      }
      return result
    },
    { selector, index },
  )
}

/** Scroll the whole page so lazy images load, then wait for them (bounded). */
async function settle(page: Page, motion: boolean) {
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {})
  await page.evaluate(async () => {
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
      scrollTo(0, y)
      await wait(80)
    }
    scrollTo(0, 0)
    const pending = [...document.images].filter((img) => !img.complete)
    await Promise.race([
      Promise.all(
        pending.map(
          (img) =>
            new Promise((resolve) => {
              img.addEventListener('load', resolve, { once: true })
              img.addEventListener('error', resolve, { once: true })
            }),
        ),
      ),
      wait(8_000),
    ])
    await document.fonts.ready
  })
  // With motion on, let entrance animations reach their end state.
  await page.waitForTimeout(motion ? 1_500 : 300)
}

// ---------------------------------------------------------------------------------------------

async function shoot(browser: Browser, width: number) {
  const height = viewportHeight(width)
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: args.motion ? 'no-preference' : 'reduce',
  })
  // tsx compiles with keepNames, which wraps functions in `__name(…)`; Playwright sends the
  // function source to the page, where `__name` does not exist. Define it as a no-op there.
  await context.addInitScript({ content: 'globalThis.__name = (fn) => fn' })
  const page = await context.newPage()
  const problems: string[] = []
  const jsErrors: string[] = []
  // Widths are shot side by side, so each keeps its own lines and main() prints them in order.
  const lines: string[] = []
  const print = (line: string) => lines.push(line)
  page.on('pageerror', (error) => jsErrors.push(error.message.split('\n')[0]))
  page.on('console', (message) => {
    if (message.type() === 'error') jsErrors.push(message.text().split('\n')[0])
  })

  try {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 })
    const status = response?.status() ?? 0
    if (status !== 200) problems.push(`HTTP ${status}`)
    // `next dev` draws its dev-tools badge over the page: not part of the design.
    await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
    await settle(page, args.motion)

    const data = await inspect(page, args.selector, nth - 1)
    const brokenImages = await page.evaluate(() =>
      [...document.images]
        .filter((img) => img.complete && img.naturalWidth === 0 && img.currentSrc)
        .map((img) => img.currentSrc.slice(0, 120)),
    )
    if (args.selector && data.found < nth) {
      problems.push(`"${args.selector}" matched ${data.found} element(s), --nth ${nth} asked for`)
      return { width, problems, warnings: 0, lines }
    }

    mkdirSync(outDir, { recursive: true })
    const png = join(outDir, `${name}-${width}.png`)
    const box = data.box
    await page.screenshot({
      path: png,
      fullPage: true,
      animations: args.motion ? 'allow' : 'disabled',
      ...(args.selector && {
        clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: box.w, height: box.h },
      }),
    })
    const json = join(outDir, `${name}-${width}.json`)
    writeFileSync(
      json,
      JSON.stringify(
        {
          url,
          width,
          viewportHeight: height,
          selector: args.selector ?? null,
          nth,
          motion: args.motion,
          ...data,
        },
        null,
        2,
      ),
    )

    const overflow = data.scrollWidth > data.clientWidth + 1
    print(
      `${String(width).padStart(5)}px  ${png}  ${Math.round(box.h)}px tall` +
        (overflow ? '  ✗ sideways scroll' : '') +
        (data.lineHeight.length ? `  ⚠ ${data.lineHeight.length} line height` : ''),
    )
    if (overflow) {
      problems.push(
        `sideways scroll: page is ${data.scrollWidth}px wide in a ${data.clientWidth}px screen`,
      )
      for (const o of data.offenders) {
        print(
          `         sticks out to ${o.right}px: ${o.label}${o.inTarget ? '' : '  (outside this section)'}`,
        )
      }
    }
    for (const w of data.lineHeight.slice(0, 12)) {
      print(
        `         ⚠ line height ${w.fontSize}px/${w.lineHeight}: ${w.label}\n             ${w.problem}`,
      )
    }
    if (data.lineHeight.length > 12)
      print(`         … ${data.lineHeight.length - 12} more in ${json}`)

    if (args.measure) {
      const sp = data.spacing
      if (sp) {
        print(
          `         section: padding top ${sp.paddingTop} · bottom ${sp.paddingBottom}` +
            ` · gap to section above ${sp.gapAbove ?? '-'} · below ${sp.gapBelow ?? '-'}`,
        )
      }
      print(
        `         ${'kind'.padEnd(7)}${'y'.padStart(8)}${'h'.padStart(7)}${'x'.padStart(8)}${'w'.padStart(7)}  ${'size/line weight'.padEnd(17)}${'colour'.padEnd(13)}${'spacing'.padEnd(8)}element`,
      )
      for (const it of data.items.slice(0, 100)) {
        const font = it.fontSize ? `${it.fontSize}/${it.lineHeight} ${it.fontWeight}` : ''
        const colour = it.color ?? it.fill ?? (it.gradient ? 'gradient' : '')
        const extra = [it.opacity !== undefined && `opacity ${it.opacity}`, it.textTransform]
          .filter(Boolean)
          .join(' ')
        print(
          `         ${it.kind.padEnd(7)}${String(it.y).padStart(8)}${String(it.h).padStart(7)}${String(it.x).padStart(8)}${String(it.w).padStart(7)}  ${font.padEnd(17)}${colour.padEnd(13)}${(it.letterSpacing !== undefined ? String(it.letterSpacing) : '').padEnd(8)}${it.label}${extra ? `  (${extra})` : ''}`,
        )
      }
      if (data.items.length > 100) print(`         … ${data.items.length - 100} more in ${json}`)
    }
    for (const message of [...new Set(jsErrors)].slice(0, 5)) {
      print(`         ✗ JavaScript error: ${message.slice(0, 200)}`)
    }
    if (jsErrors.length) problems.push(`${jsErrors.length} JavaScript error(s)`)
    for (const src of brokenImages.slice(0, 5)) print(`         ✗ broken image: ${src}`)
    if (brokenImages.length) problems.push(`${brokenImages.length} broken image(s)`)

    if (args.a11y) {
      let axe = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      if (args.selector) axe = axe.include(args.selector)
      const { violations } = await axe.analyze()
      for (const v of violations) {
        const where = v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(' | ')
        print(`         ✗ a11y ${v.id} (${v.impact}): ${v.help}. ${v.nodes.length}×: ${where}`)
      }
      if (violations.length) problems.push(`${violations.length} accessibility violation(s)`)
    }
    return { width, problems, warnings: data.lineHeight.length, lines }
  } finally {
    await context.close()
  }
}

async function main() {
  let browser: Browser
  try {
    browser = await chromium.launch()
  } catch (error) {
    fail(
      `Chromium did not start. Install it once per computer: pnpm exec playwright install chromium\n  ${(error as Error).message.split('\n')[0]}`,
    )
  }

  try {
    await fetch(args.base, { method: 'HEAD', signal: AbortSignal.timeout(10_000) })
  } catch {
    await browser.close()
    fail(
      `nothing answers at ${args.base}. Start \`pnpm dev\` (or \`pnpm preview\` and pass --base http://localhost:8787)`,
    )
  }

  console.log(
    `Shooting ${url}${args.selector ? ` → ${args.selector}${nth > 1 ? ` (match ${nth})` : ''}` : ' (whole page)'}` +
      ` at ${widths.join(', ')}${args.motion ? ', motion on' : ', reduced motion'}\n`,
  )
  // Three widths at a time: most of a shot is waiting for the page, so this is about three times
  // as fast as one after the other, and still light enough for `next dev`.
  const results: Awaited<ReturnType<typeof shoot>>[] = new Array(widths.length)
  let next = 0
  const worker = async () => {
    while (next < widths.length) {
      const at = next++
      results[at] = await shoot(browser, widths[at])
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(SIDE_BY_SIDE, widths.length) }, worker))
  } finally {
    await browser.close()
  }
  for (const result of results) for (const line of result.lines) console.log(line)

  const failed = results.filter((r) => r.problems.length)
  const warnings = results.reduce((sum, r) => sum + r.warnings, 0)
  console.log(`\n${results.length} width(s) shot into ${outDir}/`)
  if (warnings)
    console.log(
      `⚠ ${warnings} line-height warning(s): fix each one, or note why Figma uses that value.`,
    )
  for (const r of failed) console.log(`✗ ${r.width}px: ${r.problems.join('; ')}`)
  process.exit(failed.length ? 1 : 0)
}

await main()
