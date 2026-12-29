<!-- kit:added -->
# Component guide: build a section

> One part of the component guide (the list of parts is at the top of `COMPONENT-GUIDE.md`). Here: §2, §2b, P5, Step 0b to Step 8b, Rules A, B and D.
> Every rule is word for word as it was in the single guide; "this guide", "above" and "below" mean all the parts.

<!-- /kit:added -->
## 2. The files you touch for every new section

| # | File | What you do |
|---|---|---|
| 1 | `src/blocks/<Pattern>.ts` | **New.** The block config: slug, labels, fields. |
| 2 | `src/blocks/pageBlocks.ts` | Import and add the block to the `pageBlocks` array. |
| 3 | `src/components/<client>/sections/<Pattern>.tsx` | **New.** The React component: pure markup, typed props. |
| 4 | `src/components/blocks/RenderBlocks.tsx` | Add one `case '<slug>':` mapping CMS data → props. |
| 5 | `@theme` in the stylesheet (see Step 0) | Add any missing Figma colours, font sizes and fonts. |
| 6 | The component's JSX (step 3) | Section styles as **inline Tailwind classes**, headings via `<Heading>`, paragraphs via `<Prose>`. See §2b. Nothing new in `utilities.css`. |
| 7 | `public/assets/images/`, `public/assets/icons/` | Static design assets exported from Figma as `.webp`. |
| 8 | `src/payload-types.ts`, `src/migrations/*` | **Generated** by commands in Step 7. Commit both. |

**Two sections built at the same time** (the commands do this when it is safe): rows 2, 4, 5 and 8, and the
seed script of Step 7b, are shared files. Each build agent writes what it needs there under `## Join` in its
section's file, and one join agent adds both sections, with one migration for the two. The build agent's own
file has the steps ("A round of two").

Never touch `wrangler.jsonc`, `next.config.ts`, `package.json`, `biome.json`, `src/platform/**` or
`.github/**` for a section. They are Flux-owned (`docs/BUILD-HANDBOOK.md` → File ownership).

---

## 2b. Styling sections: inline classes, `<Heading>`, `<Prose>`

> **House rule (since 2026-11-23):** a section's styles are written **inline**, as Tailwind classes
> on the component's JSX. Do **not** add a block of `.pattern__child { @apply … }` rules to
> `utilities.css`. Headings are always `<Heading>` and paragraphs always `<Prose>`, both from
> `@/components/ui`.

| Style | Where it goes |
|---|---|
| Section layout, spacing, colours, borders, positioning, responsive variants | Inline `className` in the section component (`cn()` for conditional classes) |
| Every `h1`–`h6` | `<Heading level={2} size={3} className="text-walnut">` |
| Every `<p>`, and CMS rich text | `<Prose variant="kicker" className="text-copper"><p>…</p></Prose>` |
| Heading ladder, `.content` text styles, `.list`, containers | `base.css` (site-wide, shared by every section) |
| Buttons, inputs | `component.css` |
| Header and footer | `layout.css` |
| Helpers used by several components (`media-bg`, `word-reveal`) | `utilities.css` |

```tsx
type HeadingProps = {
  level?: 1 | 2 | 3 | 4 | 5 | 6  // semantic tag (SEO, screen readers); default 2
  size?: 1 | 2 | 3 | 4 | 5 | 6   // visual step on the base.css ladder; defaults to level
  className?: string             // colour, alignment, spacing
  children: React.ReactNode
}
type ProseProps = {
  variant?: 'body' | 'sm' | 'kicker' | 'kicker-label' | 'kicker-sm'  // text style from base.css
  className?: string                                // colour, alignment, max-width
  children: React.ReactNode                         // <p> tags (no classes) or <RichText>
}
```

What still applies inline: tokens only (no `[]` arbitrary values; a missing value is added to
`@theme` first), breakpoints from `@theme` (`max-768:`), no `style={{…}}`. Keep long class lists
readable: one `cn()` argument per concern (layout, spacing, responsive) when a line gets long.

**The one gotcha: shared CSS beats inline classes.** `base.css`, `component.css` and `layout.css`
are imported without a cascade layer, so their rules win over any Tailwind utility, whatever the
specificity. `<h2 className="text-32">` is ignored because `h2 { @apply text-heading-3 }` wins.
So:
- Change a heading's size with `<Heading size>`, a paragraph's style with `<Prose variant>`, or add
  a step to `base.css`. Never fight it with a `text-*` class.
- Colour, alignment, margin and max-width classes on `<Heading>` / `<Prose>` work: `base.css` does
  not set those on headings or on `.content p`. (Colour on `<Prose>` is inherited by its `<p>`s.)

**Overlays: never miss one, match Figma exactly, and write them in Figma's Dev Mode format.**
Many sections and cards have a scrim, tint or gradient over a photo or video. It is easy to miss
because it is not a visible "element". Without it, the text loses contrast and the section looks
wrong. For every section and card:

1. **Find it.** In Figma, check each image/video frame for a layer above it (a rectangle with a
   fill, a gradient, a layer `opacity`, or a blend mode). Also check the image's own *fills* list:
   Figma often stacks a colour or gradient fill on top of the image (or video) fill.
   `get_design_context` can return **nothing** for a rectangle whose fill is a video or a cropped
   image (the home hero did): then read the fills with a read-only `use_figma` script
   (`node.fills`, plus `gradientTransform` for the direction and end point) instead of
   concluding there is no overlay.
2. **Copy the exact values.** Colour, opacity, gradient angle, every stop and its position, blend
   mode. A gradient's alpha is its stop alpha × the fill's opacity (stop 0.45 in a 50% fill is
   0.225). Read the desktop **and** mobile frames: the mobile overlay is often different.
3. **Write it the way Figma's Dev Mode CSS shows it** (house rule since 2026-12-07), as an
   arbitrary `bg-[linear-gradient(…)]`, so the class can be compared with Dev Mode at a glance:

   ```
   Figma Dev Mode:  background: linear-gradient(0deg, rgba(0,0,0,0.20) 0%, rgba(0,0,0,0.20) 100%),
                                url(<image>) lightgray 50% / cover no-repeat;
   Overlay layer:   bg-[linear-gradient(0deg,rgba(0,0,0,0.2)_0%,rgba(0,0,0,0.2)_100%)] bg-center bg-cover bg-no-repeat
   Image wrapper:   bg-[lightgray]
   ```

   - **Never** `bg-black/20` and never a `--background-image-*` token for an overlay: the
     arbitrary gradient is one of the two places `[]` is allowed (Rules B 6).
   - A **flat** fill is still written as a gradient with the same colour at 0% and 100%, exactly as
     Dev Mode prints it.
   - Spaces inside `[]` become `_`; keep Figma's stop positions to the last decimal (`28.765%`).
   - **`bg-[lightgray]` goes on the image's wrapper, never on the overlay.** In Figma it is the
     colour behind the image while it loads. The overlay sits *above* the `<img>`, so a
     background colour on it would paint the photo grey. Exception: a section that already has
     a deliberate placeholder (the hero's umber behind white text) keeps it.
   - Several stacked fills → one `bg-[…]` with the layers comma-separated, **top fill first**
     (CSS order; the Plugin API's `fills` array is bottom first, Dev Mode prints top first). Leave
     out a fill whose opacity is 0 and say so in the comment.
   - Different on mobile → `max-768:bg-[linear-gradient(…)]` on the same element.
   - Blend mode → `mix-blend-multiply` etc. (it makes a backdrop root, see CSS rule 26).
   - A **progressive** background blur (Figma effect `BACKGROUND_BLUR`, `blurType: PROGRESSIVE`)
     has no CSS equivalent: put the blur on its own layer and mask it with the same ramp
     (`mask-t-from-0%` for 0 at the top → full at the bottom). Figma's blur radius ÷ 2 = CSS px.
4. **Stack it right.** The parent is `relative` (+ `overflow-hidden` if it has `rounded-*`) and
   carries `bg-[lightgray]`; the image, then the overlay (`absolute inset-0`, `aria-hidden="true"`,
   no content), then the text in a `relative` wrapper so it sits above. Hover overlays animate
   `opacity` only.
5. **Comment the source** above it: the node ID and the values in words, e.g.
   `{/* Figma 2203:5251: black at 10% over the image. */}`.

```tsx
<div className="relative overflow-hidden rounded-5 bg-[lightgray]">
  <SiteImage ... fill />
  {/* Figma 2203:5251: black at 10% over the image. */}
  <div
    aria-hidden="true"
    className="absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,0.1)_0%,rgba(0,0,0,0.1)_100%)] bg-center bg-cover bg-no-repeat"
  />
  <div className="relative">…text…</div>
</div>
```

**Line height: every text sets Figma's value; never inherit it, never `normal` on a fallback font.**
Most "the spacing is off" reports are line boxes, not gaps: the gap is right, but the text above
it is 2–8px shorter or taller than Figma's. Two causes, both caught by `pnpm visual:shoot`'s
line-height audit (Step 8b):

1. **Inherited 1.5.** Tailwind's preflight sets `line-height: 1.5` on `html`. Any element with no
   `leading-*` (a badge `<li>`, a `<span>` label, a link) inherits it, so an 11px badge becomes
   16.5px tall instead of Figma's 14px. Every element that holds text gets a `leading-*` (or a
   `<Heading>` / `<Prose variant>` / `.btn` that sets one).
2. **Figma "Auto" ≠ CSS `normal`.** "Auto" is the font's own line height *in Figma's copy of the
   font*. CSS `normal` is measured from whatever font the browser actually draws. When the brand
   font has no web font file yet (a licensed font waiting on the client), the browser draws a
   fallback and `normal` comes out wrong: ELE's 13px kickers were 16px instead of Figma's 18px,
   and every gap around them drifted. So:
   - **Figma "Auto" → the text node's height in px for one line** (`get_metadata` gives it:
     a single-line 13px Le Monde text is 18 tall) → `leading-18`. With `--spacing: 1px`,
     `leading-<n>` is n px; no token needed.
   - **Figma % or px → that value** (`leading-heading` for 140%, `leading-28` for 28px).
   - **Text trimmed to cap height** (`leadingTrim: CAP_HEIGHT`, buttons, tabs, tags) →
     `leading-none` plus Figma's padding.
   - `leading-auto` (`normal`) only for a font whose web font file **is** loaded, and only after
     checking that the rendered height equals Figma's.
   - Record each font's Auto heights in DESIGN-TOKENS.md ("Auto line heights") once, so every
     section uses the same numbers.

**Gaps: rebuild Figma's auto-layout, frame for frame.** The other cause of drifting space is a
structure that differs from Figma's:

- Read the **nesting** in `get_design_context`: each Figma auto-layout frame becomes one flex/grid
  element with that frame's `gap`. If Figma puts kicker, heading and body in one frame 14px apart
  and the link in the parent 20px below, the JSX has the same two levels. Putting the body in the
  outer level gave the home feature panel 20px instead of 14px.
- **An element taller than its row must not grow the row** when Figma lets it overhang. Compare
  the y of each sibling in `get_metadata`: a 37px link beside 29px tabs that starts 8px *above*
  them gets `-mt-8` (stays heading → tabs was 28px instead of 20px); a 26px divider beside 22px
  badges gets `-my-2`.
- Gaps and paddings come from `get_metadata` coordinates (next y − previous y − previous height),
  never from a screenshot "by eye".

**A new class does nothing in `pnpm dev`?** Tailwind only generates classes it finds in your
files, and the dev server occasionally misses a save (most often when a component and a CSS file
change at the same moment). Save the component again, or restart `pnpm dev`. Do not work around it
with a rule in a CSS file.

**Older sections** still styled in `utilities.css` are legacy. When you next change one, move its
rules inline, swap its `.title` / `.content` wrappers for `<Heading>` / `<Prose>`, and delete its
block from `utilities.css`.

---

<!-- kit:added -->
## 3. Page mode, continued: build the sections (P5)

<!-- /kit:added -->
### P5 — Build each new section, top to bottom

For each **New** row: Steps 1–6 below. For each **Variant** row: add the field to the existing
block and the variant class in CSS. For each **Custom class** row: hooks + CSS as in the P2 note,
then set the field. **Reuse** rows need no code.

Build the sections top to bottom. For each one: Steps 1–8b. Mark it **Built** in
`docs/build-kit/pages/<slug>.md` **only after Step 8b passes**, and update its rows in the
notes table (Step 1). Then set the block to `Built` in `pages/BLOCKS.md` with a ✓ after this page
in **Used on**, and the page's status in `pages/INDEX.md` (`In progress (n of m built)`). A change
to a block that other pages already use re-runs Step 8b on those pages too. Every build chat ends with its sections **visible on the local site**:
Step 7 (migration created and applied locally) and Step 7b (seed script updated and run). The
hand-over lists any notes rows still `To do` and any Step 8b differences the user agreed to leave.
A difference that could not be removed is also written on the section's row in the plan (the numbers and
why), so it is not lost with the chat.

<!-- kit:added -->
---

<!-- /kit:added -->
## Step 0b — The section base (once per site, with the first section)

A fresh starter has no block system. The steps below use these files as if they exist, so whoever builds
the **first section** makes the missing ones first, in the same job, with that section as the first block.
(An empty block list gives no usable types, so it is never made on its own.) Make only what is missing. A
file that exists keeps its names and props, and the examples in this guide adapt to it: if `CtaButton`
takes `look` here instead of `fill` / `line`, use `look`.

| File | What it holds |
|---|---|
| `src/fields/link.ts` | `linkFields()`: label, page or address, new tab. The address is validated: only `/`, `#`, `https://`, `mailto:`, `tel:` |
| `src/fields/media.ts` | `mediaFields({ types, required, imageHint })`: image, optional phone image, and a video with the image as its poster |
| `src/fields/cta.ts` | `ctasField({ name, maxRows })`: an array of `linkFields()` plus Style (Outline / Filled) |
| `src/fields/customClass.ts` | `withCustomClass(block)`: adds the `customClass` text field as the block's last field |
| `src/blocks/pageBlocks.ts` | `pageBlocks: Block[] = [ …blocks ].map(withCustomClass)` |
| `src/lib/links.ts` | `resolveCtas()` and the `CtaLink` type; it uses the `resolveLink()` that is already there (often `src/lib/navigation.ts`). Client components import only types from a file that loads Payload |
| `src/lib/mediaField.ts` | `resolveMedia()`: `{ type, desktop, mobile, alt }` or the video with its poster; `null` when the image is missing |
| `src/components/blocks/RenderBlocks.tsx` | The `switch (block.blockType)`, one `case` per block, `default: return null`, and the `file()` helper |
| `src/collections/Pages.ts` | A `layout` field: `type: 'blocks'`, `label: 'Sections'`, `blocks: pageBlocks`. Keep `content`: legal pages use it |
| `src/app/(frontend)/[[...slug]]/page.tsx` | `layout: true` in the `select`; a page with sections renders `<RenderBlocks blocks={page.layout} />` full width without the title heading (the hero has the `h1`). A page without sections stays as it is. Keep the JSON-LD and the `Welcome` fallback |

Then Step 7: one migration for the base and the first block together. Check that a page without sections
still answers 200.

---

## Step 1 — Read Figma and decide the pattern name

Use the Figma MCP (`get_design_context` on the frame; load the `figma:figma-design-to-code` skill
first). Collect, **exactly as Figma gives them, never rounded**:

- **Every frame of the section**: `get_design_context` and `get_screenshot` on the desktop
  frame, the mobile frame and every other frame that exists (1920 / 1280 / 1024 / 768). Note the
  node IDs: Step 8b compares against these screenshots (§0 rule 1).
- Section top/bottom padding (Y-axis) from each of those frames.
- The section's row in the plan's **Responsive decisions** table (P2b). In **section mode** (no
  plan), make those decisions now with §3c and list them, with any `Assumption`, in your report.
- Horizontal padding (X-axis) → which `.container-fluid*` it matches.
- Content-frame max width (if centred).
- Every text node's **line height as a px value** (Figma "Auto" → its one-line height from
  `get_metadata`; §2b → "Line height") and every auto-layout frame's **nesting and gap**
  (§2b → "Gaps").
- Every colour, font family, font size, line height, letter spacing, radius, shadow, gap. Match
  colours, fonts, sizes and buttons against `docs/build-kit/DESIGN-TOKENS.md` first and use the existing
  token. Only a value missing from it is new (add it to both the CSS and that file).
- **Designer notes & behaviour for this section** (or header/footer): read its rows in the plan's
  notes table (P1b). Build every `section` / `header-footer` row now and mark it `Done`. For
  `animation` rows, build the **structure** the motion needs now (the strip as one row of items,
  the element the loader replaces, a hook class on what will reveal), so §3b only adds motion.
  In **section mode** (no plan), run P1b's four checks on this node first: `get_comments` filtered
  to it, `get_metadata` on its parent for notes beside it, state frames, motion. Open every link
  in them (P1b → "Open every link"). List what you find, and each link with whether it was
  opened, in your report.
- Hover, focus, active and open states: from state frames or notes; never invented silently. If
  Figma has none, follow Rules B 12 and write the assumption.
- Images and icons to export (content images only, never overlays or rounded-corner masks).
- Every overlay on an image, video or card: its colour, opacity, gradient stops and blend mode,
  for desktop and mobile. You build it in Tailwind (§2b → "Overlays").

**Name by layout pattern, never by page or content** (CSS rule 22):

| Good | Bad |
|---|---|
| `ImageWithContent`, `CardsGrid`, `ZigzagSection`, `SliderSection`, `CtaBand`, `FaqAccordion` | `AboutZigzag`, `HomeSlider`, `TeamCards`, `ServicesGrid` |

The same name is used for: block file (`ImageWithContent.ts`), block slug (`imageWithContent`),
component (`ImageWithContent.tsx`) and section class (`.image-with-content`).

---

## Step 2 — Map every piece of the design to a Payload field

Anything an editor might want to change is a field. Fixed decoration (dividers, arrows, icons
that are part of the design) stays in code.

| In Figma you see… | Payload field | Notes |
|---|---|---|
| Small label / kicker / eyebrow | `type: 'text'` | |
| Heading | `type: 'text'` | Use `textarea` if the design has a forced line break. |
| One short paragraph | `type: 'textarea'` | Split on blank lines → several `<p>`. |
| Long formatted copy (bold, links, lists) | `type: 'richText'` | Render with `<RichText>` inside `.content`. |
| One image | `type: 'upload', relationTo: 'media'` | Or `...mediaFields({ types: ['image'] })` for desktop + mobile. |
| Image **or** video background | `...mediaFields()` from `src/fields/media.ts` | Resolve with `resolveMedia()`. Max one set per block or row. |
| One link / button | `...linkFields()` from `src/fields/link.ts` | Page picker or URL + new-tab. Resolve with `resolveLink()`. |
| A row of buttons | `ctasField({ maxRows: 2 })` from `src/fields/cta.ts` | Read with `resolveCtas()`, draw with `<CtaButton>` (Rules A → "Buttons"). |
| Repeating cards / list items / slides | `type: 'array'` with sub-fields | Always set `maxRows`, `labels`, `admin.initCollapsed: true`. |
| Show/hide toggle | `type: 'checkbox'` | |
| Design variant (left/right image, columns) | `type: 'radio'` (2–3 options) or `'select'`, with `defaultValue` | Prefer this over a near-duplicate block. Colour/spacing-only differences get no field: custom class (P2 note). |
| A number or stat | `type: 'number'` or `text` | `text` if it has units ("120+"). |
| Picks other content (stays, articles) | `type: 'relationship', relationTo: '<collection>'` | Check page `depth` covers it. |
| Phone / email | `type: 'text'` (`type: 'email'` for email) | Render as `tel:` / `mailto:` (HTML rule 10). |

**Field rules**

- `name` is camelCase and **is a database column. Renaming or deleting one later is a schema change
  that drops data.** Choose names carefully; ask before renaming.
- Always give `label` (when the camelCase name reads badly) and an `admin.description` in plain
  language: what it is, where it shows, recommended image size/weight (e.g. "1440 × 900, under 400 KB").
- Mark a field `required: true` only when the section is broken without it.
- No hard-coded client copy in components. An empty optional field renders nothing.
  (Exception: if this clone already uses "designer default" fallbacks — like
  `IntroStatement.ts` here — follow the clone's convention and say so in `admin.description`.)
- Do not add a custom-class field. `pageBlocks.ts` adds `customClass` to every block automatically.
- Group a block with many fields into tabs (`type: 'tabs'`; unnamed tabs do not change columns).

---

## Step 3 — Write the block config

`src/blocks/ImageWithContent.ts`

```ts
import type { Block } from 'payload'

import { ctasField } from '../fields/cta'
import { mediaFields } from '../fields/media'

/**
 * Image beside a heading, copy and buttons. Image side is switchable.
 * Rendered by RenderBlocks → src/components/<client>/sections/ImageWithContent.tsx
 */
export const ImageWithContentBlock: Block = {
  slug: 'imageWithContent', // camelCase, unique, never change after first migration
  labels: { singular: 'Image with content', plural: 'Image with content' },
  fields: [
    {
      name: 'imagePosition',
      label: 'Image side',
      type: 'radio', // 2–3 options → radio; longer lists → select
      defaultValue: 'left',
      options: [
        { label: 'Left', value: 'left' },
        { label: 'Right', value: 'right' },
      ],
      admin: { layout: 'horizontal' },
    },
    { name: 'kicker', type: 'text', admin: { description: 'Small line above the heading.' } },
    { name: 'heading', type: 'text', required: true },
    {
      name: 'body',
      type: 'textarea',
      admin: { description: 'Leave a blank line between paragraphs.' },
    },
    ...mediaFields({ types: ['image'], required: true, imageHint: '800 × 600, under 300 KB.' }),
    ctasField({ name: 'buttons', maxRows: 2 }),
    {
      name: 'items',
      type: 'array',
      maxRows: 6,
      labels: { singular: 'Point', plural: 'Points' },
      admin: { initCollapsed: true, description: 'Bulleted points under the copy.' },
      fields: [{ name: 'text', type: 'text', required: true }],
    },
  ],
}
```

Then register it in `src/blocks/pageBlocks.ts`:

```ts
import { ImageWithContentBlock } from './ImageWithContent'
// …
export const pageBlocks: Block[] = [
  // …existing blocks (order = order in the admin "Add block" menu)
  ImageWithContentBlock,
].map(withCustomClass)
```

---

## Step 4 — Generate types (so the renderer gets autocomplete)

```bash
pnpm generate:types:payload
```

This rewrites `src/payload-types.ts`. Now `block.heading`, `block.items` etc. are typed inside
`RenderBlocks`.

---

## Step 5 — Write the section component

`src/components/<client>/sections/ImageWithContent.tsx`

Rules for the component file:

- **Server component by default.** Add `'use client'` only if the section needs state, effects or
  event handlers (sliders, accordions, tabs). Better: keep the section a server component and put
  only the interactive piece in a small client child.
- **Every toggle opens and closes smoothly — build the motion with the toggle, not later in §3b.**
  Accordions, FAQs, tabs, dropdowns, the mobile menu, "read more", show/hide filters, link columns
  that fold on phones: nothing may snap open or shut. React sets the state (`aria-expanded`, a
  `data-*` attribute); CSS transitions do the motion:
  - *Grows in place (accordion, fold-out list):* never toggle `hidden` / `display: none` (it cannot
    animate) and never measure heights in JS. Wrap the panel in a grid that goes from
    `grid-rows-collapsed` to `grid-rows-expanded` with `transition-all`, and give its only child
    `min-h-0 overflow-hidden`. Add the tokens to `@theme` once per clone if missing (additive, no
    `[]`): `--grid-template-rows-collapsed: 0fr; --grid-template-rows-expanded: 1fr;`. Example:
    `src/components/elewana/FooterColumn.tsx`.
  - *Floats over the page (dropdown, menu panel, tab content swap):* keep it mounted after the first
    open so it can animate out; closed = `invisible opacity-0` (plus a small `translate-y-*` if
    Figma slides it), open = `visible opacity-100`, with `transition-all`.
  - *Icons (chevron, plus → minus):* `rotate-*` / `scale-*` with a transition.
  - *Timing:* Figma's if it gives one; otherwise ~300ms for height, ~200ms for fades, on the clone's
    easing token, with `{/* Assumption: no Figma timing */}` next to the classes.
  - *Always:* `motion-reduce:transition-none`; `aria-expanded` + `aria-controls` on the trigger; the
    closed panel gets `inert` so its links are not tabbable while hidden. A toggle that exists at
    some widths only (e.g. phones) uses `max-*:invisible` instead, since `inert` cannot be
    responsive; with `transition-all` it stays visible until the close has finished.
- **Props are plain, already-resolved values** (strings, `{ url, alt }`, `{ label, href, newTab }`).
  The component never imports Payload, never fetches, never knows about `blockType`.
- Accept `className` and merge it onto the `<section>` with `cn()` (this is the editor's custom class).
- Images: `SiteImage` from `@/components/ui` (CI fails on a direct `next/image` import).
- Links: `next/link` for internal hrefs, `<a>` for external, `tel:` and `mailto:`.
- **Buttons: always `<CtaButton>`** from `@/components/ui`, never your own `<Link className="btn …">`
  (Rules A → "Buttons").
- **Styles inline** as Tailwind classes; headings with `<Heading>`, paragraphs with `<Prose>` (§2b).
- Short doc comment at the top; brief comments on non-obvious logic only.

```tsx
import { CtaButton, Heading, Prose, SiteImage } from '@/components/ui'
import type { CtaLink } from '@/lib/links'
import { cn } from '@/lib/utils'

type Photo = { url: string; alt: string; width?: number | null; height?: number | null }
type Button = CtaLink

interface ImageWithContentProps {
  /** Editor's "Custom CSS class", added to the <section>. */
  className?: string
  imagePosition?: 'left' | 'right'
  kicker?: string
  heading: string
  paragraphs?: string[]
  image: Photo
  buttons?: Button[]
  items?: string[]
}

/** Image beside heading + copy + buttons. Pattern: image-with-content. */
export function ImageWithContent({
  className,
  imagePosition = 'left',
  kicker,
  heading,
  paragraphs = [],
  image,
  buttons = [],
  items = [],
}: ImageWithContentProps) {
  return (
    <section
      className={cn(
        'image-with-content bg-linen pt-100 pb-100 max-1024:pt-60 max-1024:pb-60 max-768:pt-40 max-768:pb-40',
        className,
      )}
    >
      <div className="container-fluid-lg">
        <div
          className={cn(
            'flex items-center gap-60 max-1024:flex-col max-1024:gap-30',
            imagePosition === 'right' && 'flex-row-reverse',
          )}
        >
          <div className="w-1/2 overflow-hidden rounded-5 max-1024:w-full">
            <SiteImage
              src={image.url}
              alt={image.alt}
              width={image.width ?? 800}
              height={image.height ?? 600}
              className="img-fluid-cover"
            />
          </div>

          <div className="flex flex-1 flex-col gap-20">
            {kicker && (
              <Prose
                variant="kicker"
                className="text-copper"
              >
                <p>{kicker}</p>
              </Prose>
            )}
            <Heading
              level={2}
              className="text-walnut"
            >
              {heading}
            </Heading>
            {paragraphs.length > 0 && (
              <Prose className="text-charcoal/70">
                {paragraphs.map((text) => (
                  <p key={text}>{text}</p>
                ))}
              </Prose>
            )}
            {items.length > 0 && (
              <div className="list copper">
                <ul>
                  {items.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
            )}
            {buttons.length > 0 && (
              <div className="flex gap-16">
                {buttons.map((button) => (
                  <CtaButton
                    key={button.href}
                    cta={button}
                    fill="primary"
                    line="dark"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
```

> Every style above is inline: there is no `image-with-content` block in `utilities.css`. The
> pattern class on the `<section>` is only a label (devtools, tests, editors' custom CSS); it has no
> rules. Headings and paragraphs get their size from `<Heading>` / `<Prose>`, colour from `className`.

---

## Step 6 — Map CMS data to props in `RenderBlocks`

Add one case to the `switch (block.blockType)` in `src/components/blocks/RenderBlocks.tsx` and
import the component at the top. This is the **only** place that knows the CMS shape.

```tsx
case 'imageWithContent': {
  const media = resolveMedia(block, { defaultType: 'image' })
  if (media?.type !== 'image') return null // required image missing → render nothing
  const upload = file(block.image) as { width?: number | null; height?: number | null } | null
  return (
    <ImageWithContent
      key={block.id ?? i}
      className={block.customClass || undefined}
      imagePosition={block.imagePosition ?? 'left'}
      kicker={block.kicker || undefined}
      heading={block.heading}
      // A blank line in the textarea starts a new paragraph.
      paragraphs={block.body?.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)}
      image={{ url: media.desktop, alt: media.alt, width: upload?.width, height: upload?.height }}
      buttons={resolveCtas(block.buttons)}
      items={block.items?.map((row) => row.text)}
    />
  )
}
```

Helpers already in the file / lib — use them, do not rewrite them:

| Helper | Use for |
|---|---|
| `file(value)` | An upload field → `{ url, alt, … }` or `null` (when only an ID came back). |
| `resolveMedia(block)` (`src/lib/mediaField.ts`) | A `mediaFields()` set → `{ type, desktop, mobile, alt }` or video. |
| `resolveLink(row)` (`src/lib/navigation.ts`) | A `linkFields()` row → `{ label, href, newTab }` or `null`. |
| `resolveCtas(rows)` (`src/lib/links.ts`) | A `ctasField()` → the complete buttons, each `{ label, href, newTab, variant }`. |
| `linksOf(rows)` | An array of link rows → only the complete ones. |
| `focalObjectPosition(media)` (`src/lib/image.ts`) | Editor's focal point → CSS `object-position`. |

**Convert `null` to `undefined`** (`block.kicker || undefined`): Payload returns `null` for empty
fields, React default props only apply on `undefined`.

**Need extra data** (e.g. latest articles, site settings)? Read it **once, above the `map`**, via a
helper in `src/lib/` that uses `src/lib/read.ts` with explicit `depth` and `select`, and only when a
block on the page needs it (see how `getJournalArticles()` is gated). Never call `payload.find`
directly — CI fails it.

---

## Step 7 — Schema: types + migration (mandatory)

Every new block, new field, renamed field or changed option is a **schema change**.

```bash
pnpm generate:types              # payload-types.ts (+ Cloudflare env types)
pnpm migrate:create add_image_with_content   # creates src/migrations/<timestamp>_add_image_with_content.ts + .json
pnpm db:migrate:local            # apply it to your local database
```

- Commit `src/payload-types.ts` **and** both migration files with the code. CI's drift gate
  (`pnpm check:migrations`) blocks the PR otherwise.
- Migrations are **additive only**: never edit or delete an existing migration.
- Read the generated migration. If it contains `DROP TABLE` / `DROP COLUMN` you did not intend
  (usually a rename), stop and ask — on deploy that deletes editors' content.
- No custom admin component added? You do not need `pnpm generate:importmap`.

**Claude runs all three commands itself**, in the build chat, and applies the migration to the
local database. The project is migration-driven (`push: false`), so nothing new renders locally
until the migration is applied. Never run `migrate:staging` / `migrate:production` or anything
with `NODE_ENV=production`: deploys do that (CLAUDE.md → "Deploy / branch flow").

---

## Step 7b — Seed the local site so the build is visible (mandatory)

**Every build chat (header/footer, sections, a whole page) ends with its output visible at
`http://localhost:3000`**, without the user typing anything into the admin. A block in code shows
nothing until a page in the database uses it, so Claude puts the content there:

1. Keep one seed script per page: `scripts/seed/<slug>.ts` (see `scripts/seed/home.ts`). It fills,
   through Payload's Local API: the page (`_status: 'published'`, SEO `meta.title` +
   `meta.description` so publishing is allowed), every block built so far **in Figma order**, the
   Header and Footer globals, and Site settings → General.
2. Text is copied from Figma. Images are the Figma exports as `.webp` in `scripts/seed/media/`
   (committed, because the chat's scratchpad is temporary), uploaded to Media with real alt text.
   Links Figma does not give are `#`. A content photo Figma does not give, or gives too small: find
   it as P1b → "Look before you ask" says, the same way as a video (step 1 below).
   **Videos** (a layer with a video fill: `get_design_context` may show nothing for it, so check
   the fills, as in "Overlays: never miss one" above): Figma never hands over the video file itself. Its
   exports give only the poster still. Seed the real video like this:
   1. **Get the source.** First use the file the plan recorded: the section's notes rows give
      its source address and its saved copy. The plan does not say where the video was looked
      for (a plan approved before kit 1.18.9, or a video the plan missed): do that search now,
      as P1b → "Look before you ask" says, and write the result in the notes row. Ask the user
      for the file only after that, saying where was looked (a Drive link is fine). Do
      not use a video linked in a comment or annotation: that is a reference, not content (P1b →
      "Two kinds of video"). Until it arrives, seed the poster
      still as an image (or the smaller version the search found), and add "video not yet
      supplied" to the P7 list.
   2. **Download it**, when the plan has no saved copy, exactly as for a reference video (P1b →
      "Open every link"), into `docs/build-kit/ref-videos/<page-slug>/content/` (gitignored: it
      is the untouched source).
   3. **Compress it to the budgets** in BUILD-HANDBOOK → "Media weight" with its `ffmpeg`
      commands (1080p H.264 under 3 MB, no audio, `+faststart`, a WebP poster under 150 KB
      taken from the video's first frame). Save both as `scripts/seed/media/<slug>-<section>.mp4`
      and `…-poster.webp`. Run `ls -lh` on them: never commit one over budget. If the loop
      can't fit the budget without visible damage, stop and ask.
   4. **Seed it.** Upload both through the same `media()` helper and set the block's media
      fields to `mediaType: 'video'`, `image: <poster id>`, `video: <video id>`. The poster's alt
      text describes the scene; the video doc gets its own alt (e.g. "… (video)") so it is
      found again by alt text on the next run.
   5. Record the source URL, the local source path and the two seed files in the page plan's
      notes table. The client may still swap it for their final cut in P7.
3. When a section is built, **add its block to the script** in its place; do not start a second
   script for the same page.
4. Run it and check the page answers:

   ```bash
   pnpm payload run scripts/seed/<slug>.ts     # local database only
   curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/<slug>   # 200, sections in the HTML
   ```

Rules for the script:
- **Local only.** It must refuse to run when `NODE_ENV=production` (the one case where
  `payload.config.ts` connects to the remote D1). Content reaches staging through the clone's
  content process (README → "Content & media"), never through a seed.
- **Re-runnable.** Find media by alt text and the page by slug, then update in place, so a second
  run creates nothing twice. It overwrites that page and the globals with the script's content;
  say so in the chat when edits made in the admin would be lost.
- Spread the existing Site settings before updating, so the Flux tab is untouched.
- Placeholder content (Figma's lorem ipsum, a still where no video source was found or supplied) stays marked as such in
  the page plan's P7 list, for the client's real content to replace.

---

## Step 8 — Verify

```bash
pnpm lint            # Biome (CI runs the same check)
pnpm dev             # http://localhost:3000/<slug> shows the seeded page (Step 7b)
pnpm exec vitest run --config ./vitest.config.mts tests/int/discipline.int.spec.ts   # code-rules test (read / image / platform seams)
pnpm code:rules <the section's own files>   # a different check from the test above: Rules A and B, and the Payload rules, that a pattern can prove
pnpm preview         # real Workers runtime + caching (next dev forces no-store)
```

**Never run `pnpm test:int` or `pnpm test` while building.** They use the local database: they delete every
local user (the admin login too) and overwrite the Site settings. The code-rules test above reads only the
source files. CI runs the full set on the pull request, with a database of its own.

The page is already seeded and published (Step 7b); the user opens it and checks the admin
fields and Live preview there. Claude checks the section against the checklist in Rules D, then
proves the look in Step 8b.

---

## Step 8b — Prove it matches Figma (mandatory, before marking Built)

Claude does this itself, for every section, the header and the footer. The section is not
**Built** until it passes.

1. **Shoot the local section at each Figma width** (`pnpm dev` running):

   ```bash
   pnpm visual:shoot /<slug> --selector ".<pattern-class>" --widths 1440,393   # + any other Figma frame width
   ```

   Screenshots land in `.visual/<slug>/` (git-ignored); the script prints each path. Use `--nth 2`
   when the pattern appears more than once on the page. Without `--widths` it shoots the Figma
   widths in `pages/INDEX.md` ("Widths:"). Next to each screenshot, a `.json` file holds the y,
   height, font size and line height of every text, image and button relative to the section top
   (`--measure` prints them): the numbers to compare with `get_metadata` below.
2. **Compare side by side** with the `get_screenshot` of the same Figma frame (Step 1). Open both
   images and go through the list, top to bottom of the section:
   - Layout: columns, order, alignment, what is shown or hidden.
   - Spacing: section padding, gaps between elements, container edges.
   - Type: font, size, weight, line height, letter spacing, **where lines break**, text colour.
   - Colour: backgrounds, borders, overlays (§2b), opacity, gradients.
   - Images: crop, focal point, aspect ratio, rounded corners.
   - Buttons, icons, dividers: size, colour, position.

   **Then measure, do not only look.** Screenshots side by side hide 2–8px differences. Read
   the y and height of each text, image and button in the section from the browser
   (`getBoundingClientRect()`, relative to the section top) and compare them with `get_metadata`'s
   numbers for the same nodes: every gap and every text height within 1px. Heights that differ
   are line-height bugs (§2b → "Line height"); positions that differ with the right heights are
   structure bugs (§2b → "Gaps"). Fix every `⚠ line height` warning `visual:shoot` prints for the
   section, or write down why Figma really uses that value.

   **Let the tool compare the numbers** (`pnpm figma:compare`, in seconds, at each Figma width):

   1. Figma's numbers: run the kit's `tools/figma-dump.js` (beside the guide folder) in Figma with
      `use_figma`: paste the file as the code, set `NODE_ID` (and `Y_FROM` / `Y_TO` when the plan row
      says the section is a "cut" of the page's frame), and save what it returns, unchanged, as
      `.visual/figma/<pattern-class>-<width>.json`. It only reads. Once for each Figma width; the
      file stays good until the design changes.
   2. `pnpm figma:compare .visual/figma/<pattern-class>-<width>.json .visual/<slug>/<pattern-class>-<width>.json`
      (the second file is the one `visual:shoot` just wrote).
   3. Every `✗` is a difference to fix, or one the plan decided on purpose: name that decision
      beside it in the section's record. Every `⚠` needs a look. Run it again after each fix.

   It compares place, size, font, colour and corners. It does not see a photo's crop, an overlay's
   look, a hover or where a line breaks: the side-by-side comparison above still does those.

   Write each difference down as one line: *what, where, Figma value, local value*.
3. **Fix and repeat** until no difference is left. Where a difference cannot be fixed (e.g. the
   browser renders a font a pixel taller than Figma), say why and get the user's OK.
4. **Shoot every other width** (`--all`, §3c) and check it against §3c's rules and the section's
   P2b row. The script fails when the page scrolls sideways and names the elements that stick
   out.
5. **Record it** in the plan: the section's Status becomes `Built (verified 8b, YYYY-MM-DD)`.

Shoot the section, not the whole page, while building: it is sharper and the comparison is
precise. The whole page is shot once in P8. `pnpm visual:shoot --help` lists every option.

---

## Rules A — HTML (JSX edition)

Your HTML rules apply to the JSX the component returns. JSX spellings: `class` → `className`,
`for` → `htmlFor`, self-closing tags end in `/>`.

1. No classes on `html`, `body`, `header`, `footer`. Style them via selectors in `base.css` /
   `layout.css` with `@apply`. (The root layout belongs to the clone; do not add classes there.)
2. No inline `style={{…}}`. Style with Tailwind classes, written inline in `className` (§2b).
   (Only exception: the `object-position` that `SiteImage` sets itself for the editor's focal point.)
3. Every link — `<a>` or `<Link>`: `href`, `role="link"`, `target`, `aria-label`, each on its own
   line. Add `rel="noopener noreferrer"` when `target="_blank"`.
4. Every `<button>`: `type="button"` or `"submit"`, `aria-label`, each on its own line.
5. Every `<section>`: pattern class (a label, no CSS rules) + `pt-*`/`pb-*` (Figma Y-axis, with responsive variants) +
   `bg-{token}`, all as utilities on the `<section>`. No `.general-padding`. No per-section bg class.
   - Inner horizontal padding: **reuse** `.container-fluid`, `.container-fluid-md` or
     `.container-fluid-lg` whose px **equals** Figma's X-axis value exactly. Never round to the
     closest one. If none matches, add the exact step to the **shared** container classes.
   - Centred content column: one inner wrapper with a single `max-w-*` equal to Figma's content frame.
   - Plus the editor's `className` via `cn()` — always last.
6. Images: **`<SiteImage>` always** (CI gate; see Rules C). Give `src`/`media`, `alt`, `width`, `height`
   (or `fill` + `sizes`). It renders `<img>` with `loading="lazy"` and `decoding="async"`.
   LCP image (first section's hero): add `lcp` → eager load + preload added automatically.
   Static assets are `.webp`/`.avif` in `/public/assets/images/`.
7. Every `h1`–`h6` is a `<Heading level={n}>` from `@/components/ui`. `size` when the look differs
   from the level; colour on `className` (`text-white`). No raw `<h2>` tags, no `.title` wrappers.
8. Every `<p>` sits inside `<Prose>` from `@/components/ui`. `variant` for kicker/small text; colour
   on `className`. No classes on `<p>`. Rich text: `<Prose><RichText data={…} /></Prose>`.
9. `alt` is never blank for content images; it comes from the Media item's alt text (required in
   the Media collection). Purely decorative images: `alt=""` + `aria-hidden`.
10. Phone: `href={`tel:${number}`}`. Email: `href={`mailto:${address}`}`.
11. Components render `<section>` only. `<main>` is provided by the page/layout — never add one in a block.
12. Section styles are Tailwind classes inline in the JSX, any utility (§2b). Theme tokens only, no
    `[]`. Remember shared CSS beats utilities: size headings and paragraphs through `<Heading>` /
    `<Prose>`, not `text-*` classes.
13. SEO: semantic elements, ARIA, **one `h1` per page**. Hero/banner-type blocks render `h1`; every
    other block starts at `h2`, its cards at `h3`. If a block can be either, add a `select` field
    `headingTag` (`h1`/`h2`, default `h2`).
14. Every input has a `<label htmlFor="x">` + `id="x"`.
15. Clean indentation.
16. Pixel-perfect: every value from Figma, exactly. Never invent tokens to "complete a scale". Never
    snap a Figma value to the nearest existing token — add the exact value as a new token. Proved
    by Step 8b, not assumed.
17. Scripts: never hand-write `<script>`. Use `next/script` with `strategy="afterInteractive"` or
    `"lazyOnload"`. Marketing tags are integration adapters (`src/components/integrations/`), never
    in a section.
18. Preloads: handled by Next — `SiteImage lcp` preloads the LCP image, `next/font` preloads fonts.
    No other preloads.
19. Never use Figma-hosted URLs. Export via MCP → convert to `.webp` → save under `public/assets/` →
    reference `/assets/...`. Content images editors may change → upload to Media instead.
20. Icons: `.webp` via `<SiteImage>`, dimensions exactly as Figma. No inline `<svg>`.
21. One `<nav>` for all screen sizes; responsive by CSS.
22. Never export overlays or rounded masks from Figma. Overlay = CSS gradient/bg colour;
    rounded corners = `rounded-*` on the element.
23. Bullets: no `<img>` dots. Wrap lists in `.list` + colour modifier; dot drawn with `::before`:
    ```html
    <div className="list blue"><ul><li>…</li></ul></div>
    ```

### Buttons: one component, everywhere

Every call-to-action button is defined once and drawn once:

| Layer | The one place | What it does |
|---|---|---|
| Admin field | `ctasField()` in `src/fields/cta.ts` | Editor sets label, link, Style (Filled / Outline) |
| Reading the data | `resolveCtas(rows)` in `src/lib/links.ts` | Drops half-filled rows, returns `{ label, href, newTab, variant }` |
| Drawing it | `<CtaButton>` in `src/components/ui/CtaButton.tsx` | The link with HTML rule 3 attributes and the `.btn` classes |
| Looks | `.btn-*` in `css/component.css` | Colours, padding, hover |

```tsx
<CtaButton cta={button} fill="copper" line="light" />          // on a dark surface
<CtaButton cta={button} variant="outline" line="light" />      // look fixed by the design
<CtaButton cta={button} className="max-768:w-full" ariaLabel={`${button.label}: ${title}`} />
```

- **The editor picks the Style; the section picks the colours.** `fill` = the Filled colour
  (`primary` mocha, `copper`), `line` = the Outline colour (`light`, `dark`, `parchment`,
  `charcoal`), because the design fixes colours per surface. `className` is for layout only.
- **Never** write `<Link className="btn …">` in a section. A new look (a new colour, a new size)
  is a new `.btn-*` class in `component.css` plus one entry in `CtaButton`'s `FILL`/`LINE` table,
  and then every section can use it.
- The `Colour` picker in `ctasField` (`colour: true`) has no matching classes yet; keep
  `colour: false` until the design defines editor-chosen colours, then wire them in `CtaButton`.
- Form buttons (`<button type="submit">`) are not CTAs: use `Button` from `@/components/ui`.

---

## Rules B — CSS

1. Files: the theme file (`style.css` — the `@theme`), `base.css`, `component.css`, `layout.css`,
   `utilities.css`. Use the clone's existing files and import order; do not create new CSS files.
2. Class names kebab-case. Children use the pattern prefix: `.image-with-content__media`.
3. Section styles are inline classes in the JSX (§2b). In the shared CSS files, `@apply` with
   Tailwind v4 utilities only. No raw CSS (except `@font-face`, `@theme` tokens and the clone's
   existing `@utility` definitions).
4. Breakpoints only from `@theme` (`max-*` / `min-*` prefixes). No `@media`.
5. All responsive variants on the same `@apply` line:
   `h1,.h1{ @apply text-heading-1 max-768:text-20 }`
6. No `[]` arbitrary values. Missing value → add a token. **First exception:** image/video overlays
   are written as Figma Dev Mode prints them, `bg-[linear-gradient(…)]` (+ `bg-[lightgray]` on the
   image wrapper), see §2b → "Overlays". **Second exception:** exact motion timing measured from a
   reference (§3b): `duration-[735ms]`, `delay-[120ms]`, `ease-[cubic-bezier(…)]`. Nothing else.
7. No fixed `h-*` / `min-h-*` (`h-full` OK). Layouts are content-driven. A height Figma fixes on
   purpose (e.g. the hero band) is a site exception, logged in `docs/build-kit/RULES-ADJUSTMENTS.md`.
8. No fixed `w-*` / `min-w-*` (`w-full` OK).
9. Tailwind in markup: see HTML rule 12 and §2b.
10. `@theme` holds: breakpoints (keep the clone's existing set; add, never rename), `--spacing: 1px`,
    font families, colours, font sizes (`--text-heading-1…6` mandatory, the rest `--text-{px}`) —
    all from Figma. **Additive only:** never change an existing token's value; other sections use it.
11. `base.css`: the heading ladder `h1…h6, .h1….h6` with responsive steps at 1440 and 1024 (+768)
    (`<Heading>` uses it), `.content p`, `.content p + p` and the `.content-*` text styles
    (`<Prose variant>` uses them), `.list`, the `.container-fluid*` classes (padding only;
    no `max-w` cap, P4). Colours are no longer
    `.title-*` / `.content-*` modifiers: they go on `className`.
12. `component.css`: `.btn` + variants (each with hover + transition), inputs, textarea, select.
13. `layout.css`: header, footer and custom-class section variants (P2 note). Nothing else.
14. `utilities.css`: helpers shared by several components only (`media-bg`, `word-reveal`). No new
    section pattern blocks: section styles are inline (§2b). Legacy blocks move inline when touched.
15. No CSS variables in `:root` or anywhere except `@theme`.
16. No `@layer` blocks.
17. Tailwind v4 syntax only (`bg-black/50`, not `bg-opacity-50`).
18. Animate `transform` and `opacity` only. One exception: a toggle growing in place
    (`grid-rows-collapsed` → `grid-rows-expanded`, Step 5). It is started by a click, so Google
    does not count it as layout shift.
19. CSS animations over JS. Scroll reveals: reuse the clone's existing reveal component
    (e.g. `FadeIn` / `TextReveal`), which uses `motion` with `LazyMotion`.
20. `font-display: swap` on every `@font-face` (prefer `next/font`, which does it).
21. Responsive always, at every width from 320 to 2560 (§3c). Use Figma's real frames wherever
    they exist. Where Figma has none, follow the section's P2b decision, and mark an assumed step
    with a `{/* Assumption: no Figma frame for … */}` comment next to the classes it sets.
    Where the mobile frame disagrees with desktop, desktop wins on content and tokens (text,
    images, colours, font families, button styles) and mobile gives only layout, spacing and
    font sizes (P2b → "Desktop and mobile frames disagree"). Never write a mobile-only colour,
    font or text; a difference the plan does not list goes in your report, built desktop's way.
22. Pattern names, never page/content names.
23. Figma value not in `@theme`? **Add it to `@theme` first**, then use it as a class.
24. `base.css`, `component.css` and `layout.css` are unlayered, so they beat inline utilities (§2b).
    Never try to override them from JSX; change the shared rule or use the component prop.
25. A new `@utility` whose name starts with a Tailwind prefix (`bg-`, `text-`, `rounded-`, …) must
    get its own class group in `extendTailwindMerge` (`src/lib/utils.ts`). Otherwise `cn()` reads it
    as the built-in group and silently drops the class next to it: `bg-mocha bg-noise` lost
    `bg-mocha`.
26. Never nest frosted glass. An element with `backdrop-blur-*` (or `opacity` < 1, `filter`,
    `mask`, `mix-blend-mode`) is a *backdrop root*: a `backdrop-blur-*` inside it blurs only that
    element's layer, not the page behind, so the photo shows through sharp. Put the outer frost
    on an `absolute inset-0` sibling layer instead (see `SiteHeader`: the bar vs. its menu panel).
    The same applies to a fade: never animate `opacity` on a wrapper of a frosted element. The blur
    sees nothing until the fade ends, then pops in. Fade the frosted element itself (see `MenuPanel`).
27. Every overlay in Figma (scrim, tint, gradient, stacked image fill, blend mode) is built, on
    desktop and mobile, with Figma's exact colour, opacity and stops, in Figma's Dev Mode format:
    `bg-[linear-gradient(0deg,rgba(0,0,0,0.2)_0%,rgba(0,0,0,0.2)_100%)] bg-center bg-cover bg-no-repeat`
    on the overlay layer and `bg-[lightgray]` on the image wrapper. Never `bg-black/20`, never
    skipped, rounded, "eyeballed" or exported as an image. See §2b → "Overlays".
28. Every element that holds text sets its line height: Figma "Auto" → the px height of one line
    from `get_metadata` (`leading-18`), Figma %/px → that value, cap-trimmed text → `leading-none`.
    Never inherit Tailwind's 1.5, never `leading-auto` on a font whose file is not loaded. See §2b →
    "Line height".
29. Spacing follows Figma's auto-layout frames one for one (same nesting, same gap per frame), and
    an element Figma lets overhang its row gets a negative margin so it does not grow the row. Every
    gap is computed from `get_metadata` coordinates. See §2b → "Gaps".
---

## Rules D — Hand-back checklist (per section)

**Payload**
- [ ] Block named by layout pattern; slug camelCase; registered in `pageBlocks.ts`.
- [ ] Every editable thing is a field, with a plain-language `admin.description`.
- [ ] Arrays have `maxRows`, `labels`, `initCollapsed`.
- [ ] `pnpm generate:types` run; `payload-types.ts` committed.
- [ ] `pnpm migrate:create <name>` run; migration read (no unintended DROP); both files committed.
- [ ] Migration applied locally; block added to `scripts/seed/<slug>.ts`, seed run, page answers 200 at `localhost:3000/<slug>` (Step 7b).

**Next.js**
- [ ] Server component unless interaction requires `'use client'`.
- [ ] Props are resolved values; no Payload import in the section component.
- [ ] `RenderBlocks` case uses `file` / `resolveMedia` / `resolveLink`; `null` → `undefined`.
- [ ] Empty optional fields render nothing (no empty wrappers).
- [ ] No `generateStaticParams`, `revalidate`, `force-static`. No direct `payload.find`.

**Markup & CSS**
- [ ] `<section>` has pattern class + `pt/pb` (+responsive) + `bg-*` + `cn(…, className)`.
- [ ] Container class px equals Figma exactly.
- [ ] Headings via `<Heading>`, paragraphs via `<Prose>`, lists in `.list`; one `h1` per page.
- [ ] Section styles inline in the JSX; nothing new added to `utilities.css`.
- [ ] All links/buttons/images carry their required attributes.
- [ ] No `[]` values (except overlays and motion timing, Rules B 6), no fixed `w-*`/`h-*`, no `@media`, no `:root` vars, no `@layer`.
- [ ] Every new token added to `@theme` first, exact Figma value.
- [ ] Every Figma overlay built (desktop + mobile), exact colour/opacity/stops, in Tailwind (§2b).

**Designer notes & behaviour**
- [ ] Every notes row for this section (P1b) is `Done`, or is an `animation` row whose structure is in place, or is `Asked` / `Won't do` with a reason.
- [ ] Every link in this section's notes (video, website) was opened, its full URL and what was measured are in the References column, and any behaviour built from it was compared with it. Links that could not be opened were reported to the user, not guessed.
- [ ] Where references disagreed, the user chose which wins, and the row says so.
- [ ] Hover/focus/active/open states match the state frames or notes (or the assumption is written down).
- [ ] Every toggle (accordion, tabs, dropdown, menu, fold-out list) opens **and** closes smoothly, is still under reduced motion, and its closed panel is `inert` or `invisible` (Step 5).
- [ ] Rows still `To do` are listed in the hand-over message.

**Look (Step 8b, §3c)**
- [ ] Every Figma frame of the section (`get_design_context` + `get_screenshot`) was read.
- [ ] `pnpm figma:compare` at each Figma width: no `✗` left, or each one is a decision named in the section's record; each `⚠` looked at.
- [ ] `pnpm code:rules` on the section's own files: no `✗` left, each `⚠` allowed by an `RA-n` entry that names the file.
- [ ] Local screenshots at each Figma width compared side by side with Figma; no differences left (or each one agreed with the user).
- [ ] Checked at every §3c width (`--all`): matches the P2b row, no sideways scroll, no overflow or clipping.
- [ ] No page-width cap (P4): at 1920 and 2560 the section spans the screen with Figma's side padding; only elements Figma draws narrower (text columns) keep their own `max-w-*`.

**Checks**
- [ ] `pnpm lint` and the code-rules test (Step 8) pass. Never the full `pnpm test:int`: it wipes local users.

---

