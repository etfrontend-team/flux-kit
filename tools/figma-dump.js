// figma-dump: Figma's numbers for one section, in the shape `pnpm figma:compare` reads.
//
// Not run by pnpm. An agent runs it inside Figma with the `use_figma` tool (read-only: it changes
// nothing in the file): paste this file as the tool's `code`, set the three values below, and save
// what it returns, unchanged, as `.visual/figma/<name>-<width>.json`.
//
//   NODE_ID  the section's frame; or the page's frame when the section is a "cut" of it
//   Y_FROM   top of the cut inside that frame (0 when the node is the section itself)
//   Y_TO     bottom of the cut (null: the whole node)
//
// MASTER COPY: tools/figma-dump.js in the Flux kit.
const NODE_ID = '0:0'
const Y_FROM = 0
const Y_TO = null

const root = await figma.getNodeByIdAsync(NODE_ID)
if (!root) throw new Error(`No node ${NODE_ID} in this file`)
// The node's page must be the current one before its children can be read.
let page = root
while (page && page.type !== 'PAGE') page = page.parent
if (page) await figma.setCurrentPageAsync(page)

const r1 = (n) => Math.round(n * 10) / 10
const box = root.absoluteBoundingBox
const top = box.y + Y_FROM
const bottom = Y_TO === null ? box.y + box.height : box.y + Y_TO
const hex = (paint) => {
  const c = paint.color
  const code = `#${[c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`
  const opacity = paint.opacity === undefined ? 1 : paint.opacity
  return opacity < 1 ? `${code} ${Math.round(opacity * 100)}%` : code
}
const WEIGHTS = { thin: 100, extralight: 200, light: 300, regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 }
const CASES = { UPPER: 'uppercase', LOWER: 'lowercase', TITLE: 'capitalize' }

const items = []
const walk = (node, inheritedOpacity) => {
  if (node.visible === false) return
  const b = node.absoluteBoundingBox
  if (!b) return
  const opacity = inheritedOpacity * ('opacity' in node ? node.opacity : 1)
  // Only what lies inside the cut (its middle, so a layer that just touches the edge is left out).
  const middle = b.y + b.height / 2
  const inside = middle >= top && middle <= bottom
  const paints = 'fills' in node && Array.isArray(node.fills) ? node.fills.filter((p) => p.visible !== false) : []
  const item = {
    id: node.id,
    name: node.name,
    x: r1(b.x - box.x),
    y: r1(b.y - top),
    w: r1(b.width),
    h: r1(b.height),
  }
  if (opacity < 1) item.opacity = r1(opacity)
  if ('cornerRadius' in node && typeof node.cornerRadius === 'number' && node.cornerRadius > 0)
    item.radius = `${node.cornerRadius}px`

  if (node.type === 'TEXT') {
    // A text with several styles: the first run speaks for it, and `mixed` says so.
    const run = node.getStyledTextSegments(['fontName', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textCase', 'fills'])
    const first = run[0]
    const style = first.fontName.style.toLowerCase().replace(/[\s-]|italic/g, '')
    const lineHeight =
      first.lineHeight.unit === 'PIXELS'
        ? r1(first.lineHeight.value)
        : first.lineHeight.unit === 'PERCENT'
          ? r1((first.fontSize * first.lineHeight.value) / 100)
          : // "Auto": the height of one line is the box height when the text is one line.
            !node.characters.includes('\n') && b.height < first.fontSize * 1.9
            ? r1(b.height)
            : 'auto'
    const paint = (first.fills || []).find((p) => p.type === 'SOLID' && p.visible !== false)
    Object.assign(item, {
      kind: 'text',
      text: node.characters,
      font: first.fontName.family,
      fontSize: first.fontSize,
      fontWeight: String(first.fontWeight || WEIGHTS[style] || 400),
      lineHeight,
      letterSpacing: first.letterSpacing.unit === 'PERCENT' ? r1((first.fontSize * first.letterSpacing.value) / 100) : r1(first.letterSpacing.value),
      textTransform: CASES[first.textCase],
      color: paint ? hex(paint) : undefined,
      align: node.textAlignHorizontal,
      mixed: run.length > 1 || undefined,
    })
    if (inside) items.push(item)
    return
  }

  const image = paints.find((p) => p.type === 'IMAGE' || p.type === 'VIDEO')
  const solid = paints.find((p) => p.type === 'SOLID')
  const gradient = paints.find((p) => p.type.startsWith('GRADIENT'))
  const drawing = ['VECTOR', 'BOOLEAN_OPERATION', 'STAR', 'POLYGON', 'LINE', 'ELLIPSE'].includes(node.type)
  if (image) item.kind = image.type === 'VIDEO' ? 'video' : 'image'
  else if (drawing) item.kind = 'icon'
  else if (solid || gradient) item.kind = 'fill'
  // A box with only a line around it (an outline button).
  const stroke = 'strokes' in node && Array.isArray(node.strokes) ? node.strokes.find((p) => p.type === 'SOLID' && p.visible !== false) : null
  if (!item.kind && stroke && 'children' in node) item.kind = 'outline'
  if (stroke && item.kind) item.stroke = hex(stroke)
  if (solid) item.fill = hex(solid)
  if (gradient) item.gradient = gradient.type
  // A drawing is one thing: its parts are not listed one by one.
  if (item.kind && inside && node.id !== root.id) items.push(item)
  if (item.kind === 'icon') return
  if ('children' in node) for (const child of node.children) walk(child, opacity)
}
walk(root, 1)
items.sort((a, b) => a.y - b.y || a.x - b.x)

return {
  source: 'figma',
  node: NODE_ID,
  name: root.name,
  width: r1(box.width),
  box: { w: r1(box.width), h: r1(bottom - top) },
  items,
}
