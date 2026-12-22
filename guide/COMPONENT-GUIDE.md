# Component Guide — Figma → Payload block → Next.js section

The house rules for building a page section on a Flux client clone (Payload CMS + Next.js on
Cloudflare Workers). Every client clone shares this structure, so the same steps work on every
project. Written for Claude Code and for developers who are new to Payload.

**First priority: the built UI matches Figma exactly at Figma's widths and looks right at every
other screen width.** §0 says how, Step 8b proves it, §3c covers the widths Figma does not draw.

**Gate: tokens first.** Before Step 0, check the build gate in
**[FIGMA-TOKENS.md](FIGMA-TOKENS.md#the-gate-tokens-first-then-build)** (in this guide folder). The gate is open only
when `docs/build-kit/DESIGN-TOKENS.md` exists, all five boxes in its Checklist are ticked, and the Figma file
you were given is listed in its Sources. If the gate is closed, **do not start**: tell the user
what is missing, using the message in that section. FIGMA-TOKENS.md scans every Figma file for the
site once (colours, fonts, sizes, H1–H6, buttons) and writes the shared CSS. Every section build
below then reuses it.

**Gate: header and footer before sections.** Once the tokens gate is open, check whether this
clone's header and footer are built (Step 0, item 8). If either is missing, **build the header and
footer first** (with the commands: the plan agent plans them and the build agent builds them; by hand:
Rules E → "Header and footer"), and only then start on
sections. Every page is checked with them in place, and they fix the container widths, nav colours
and link styles the sections sit between. If the user shared only a section or a page, say so and
ask for the header and footer Figma links (a page frame usually contains them):

> The header and footer aren't built yet, so I haven't started on sections.
> Please share the header and footer Figma links (or confirm they're in this page frame) and say
> `Build the header and footer following COMPONENT-GUIDE.md`.

Skipping this is allowed only when the user explicitly says so; log it in
`docs/build-kit/RULES-ADJUSTMENTS.md` as an `RA-n` entry (see "Breaking a rule" under Rules C).

**Shortcut commands (no link needed):** `/flux:build-page <page>`, `/flux:build-section`, `/flux:fix-section` and `/flux:fix-animation`
find the Figma frames through the page map (`docs/build-kit/pages/INDEX.md`) and the block list
(`pages/BLOCKS.md`), work out from the plan file where to resume, and then follow this guide
exactly (Rules E → "Shortcut commands").

**How to use it:** paste a Figma link and say `Build this following COMPONENT-GUIDE.md`.
The link can be either of two things, and Claude must work out which before doing anything else:

| You shared… | How to tell | Mode |
|---|---|---|
| **One section** (a hero, a card grid, a CTA band) | The frame is a single horizontal band of the page | **Section mode:** Steps 0–8 |
| **A whole page** (Home, About, a landing page) | The frame contains several stacked bands, usually with a header and footer | **Page mode:** §3 first, then Steps 1–6 for each new section, then §3's finish steps |

When unsure, run `get_metadata` on the link: one band → section mode; several stacked child
frames → page mode.

> This guide adds rules. It never relaxes `CLAUDE.md`, `docs/BUILD-HANDBOOK.md` or a CI gate.
> Where your HTML/CSS rules and a boilerplate gate disagree, Rules C says which one wins and why.

---

## 0. Fidelity first: exactly like Figma, good at every width

**The first priority of every build:** the page looks exactly like the Figma frames at the widths
Figma draws, and looks designed (not broken or stretched) at every width in between and beyond.
Spend the Figma calls, screenshots and time this takes. A section is not **Built** until Claude
has proved the match (Step 8b) and checked every width (§3c).

**1. Read every frame Figma has, with a picture.**
- Per section: `get_design_context` **and** `get_screenshot` on the desktop frame, the mobile
  frame and every other frame that exists for it (1920, 1280, 1024, 768…), even when only the
  spacing differs. The screenshots are the reference for Step 8b, so keep their node IDs in the
  plan.
- Never run `get_design_context` on a whole page: it is too large and loses detail. P1 splits
  the page with `get_metadata`, then each section is fetched on its own node.
- Re-fetch a node whenever a value is unclear or was not noted. Never guess a value from memory.
- `get_comments` for the file in P1b. Every designer instruction is a requirement (P1b).

**2. Claude checks its own work against Figma (Step 8b).** For every section, Claude screenshots
the local site at each Figma width, puts it beside Figma's screenshot, lists every difference and
fixes it, and repeats until none are left. The user's check in the browser is a second look, not
the only one.

**3. Every width works (§3c).** Widths Figma does not draw follow §3c's rules. Anything §3c leaves
open (a 3-column grid on a tablet, wide screens) is decided in the plan (P2b), not improvised.

**4. Model.** Plan, build and verify on the strongest available model (Opus). Judging small
visual differences is where a weaker model slips. The kit's agents have their model set in their own file
(`agents/*.md`), whatever model the chat uses: Opus to plan, build, animate, fix and compare with Figma;
Sonnet for the motion and code checkers, which measure or check against written rules.

**5. The plan file is the record.** Long chats are summarised automatically, and summaries drop
details: a padding value, a designer note, an agreed decision. So every decision is written to
`docs/build-kit/pages/<slug>.md` as soon as it is made, and each phase reads from the file, not
from memory. Keep going in the same chat: there is no limit on how many phases or sections one
chat runs, and never tell the user to start a new chat.

**Who does what.** With the `/flux:` commands, the chat you type in is the **manager**: it talks to the user
and runs the agents, and does no phase itself (`skills/build-page/SKILL.md` → "The manager's rule"). Where
this guide says "ask" or "show the user", an agent reports it and the manager asks.

| Phase | What | Agent | Ends with |
|---|---|---|---|
| 1 | Design tokens ([FIGMA-TOKENS.md](FIGMA-TOKENS.md)), once per Figma file | Setup agent | Gate open |
| 2 | Page plan: P1–P3, **including P1b (designer notes, state frames, motion) and P2b (responsive decisions)** (+ P4 shared styles) | Plan agent | Inventory, notes table and responsive table approved and saved to `docs/build-kit/pages/<slug>.md` |
| 3 | Header and footer, **if not built yet: always before any section**. Planned and approved like a page | Plan agent, then Build agent (the header, then the footer) | Globals built, migrated, seeded locally (Step 7b) and verified (Step 8b) |
| 4 | Sections (P5), read from the inventory file | Build agent, a new one for each | Rows marked **Built** only after Step 8b passes, visible on the local site (Steps 7, 7b) |
| 5 | P6 migration check, P7 real-content list, P8 whole-page check | Build agent | Drift gate clean, list in the plan |
| 6 | Animation & behaviour (§3b): loader, smooth scroll, reveals, motion, every `animation` row in the plan's notes table. A section's rows with a reference video or website are done right after that section is built (phase 4); the rest after the sections | Animation agent | Every notes row **Done**, **Asked** or **Won't do** |
| fix | Visual fixes (Figma node link or exact CSS in the prompt) | Build agent | Step 8b passes again for the section |

**6. Fix prompts carry the answer.** "Header bg is wrong" makes Claude go and search for it.
Paste the Figma node link and, where you have it, the exact CSS from Figma Dev Mode. That gives
the most precise fix.

---

## 1. Payload in five minutes (read this once)

| Term | What it is | Where it lives |
|---|---|---|
| **Collection** | A table of documents editors manage (Pages, Media, Stays…). | `src/collections/*.ts` |
| **Global** | A single document (Header, Footer, Site settings). | `src/globals/*.ts` |
| **Field** | One input in the admin (text, image, list…). Each field becomes a **database column**. | Inside a collection, global or block |
| **Block** | A reusable *page section* definition: a named set of fields. Editors stack blocks to build a page. | `src/blocks/*.ts` |
| **`layout`** | The field on `Pages` that holds the stacked blocks, top to bottom. | `src/collections/Pages.ts` |
| **`slug` (block)** | The block's ID. Saved on each section as `blockType`. Used by the renderer to pick a component. | The block config |
| **Migration** | A generated file that changes the database to match your fields. **Required for every schema change**, or CI fails. | `src/migrations/` |
| **`payload-types.ts`** | TypeScript types generated from your fields. Gives you autocomplete for `block.heading` etc. | `src/payload-types.ts` (generated, never hand-edit) |
| **Upload field** | A field that points at a file in the `media` collection. Arrives as `{ url, alt, width, height, focalX, focalY }`. | `type: 'upload', relationTo: 'media'` |
| **Depth** | How far Payload "expands" related documents. At depth 0 an image is just an ID; at depth 1+ it is the full object. Pages load at depth 1 (raise it only when a block needs more). | `src/app/(frontend)/[[...slug]]/page.tsx` |
| **Drafts / Live preview** | Pages autosave drafts; the admin preview iframe re-renders as editors type. Publishing purges the edge cache. | Already wired. Nothing to add per block. |

**How a section reaches the screen:**

```
Editor adds block in admin → saved in Pages.layout (D1 database)
  → page route reads the page (src/lib/read.ts, depth 1)
  → <RenderBlocks> switches on block.blockType
  → maps CMS fields to props
  → <YourSection {...props} /> renders <section> markup + CSS classes
```

---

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

## 3. Page mode (when the link is a whole page)

A page in this boilerplate is **not a component**. It is a `Pages` document in the CMS whose
`layout` is a stack of blocks. So a full Figma page becomes: *several blocks* (some reused, some
new) + *one page created in the admin* that stacks them. Never build a page as one big block or
one big component.

### P1 — Split the page into sections

Run `get_metadata` on the page link (it lists the child frames). Do **not** run
`get_design_context` on the whole page — it is huge and loses detail. Each direct child band with
its own background or vertical padding is one section. Then fetch each section on its own node ID.

### P1b — Collect designer notes, states and motion (never skip)

Designers put instructions **beside** the design, not in it. `get_metadata` and
`get_design_context` on a section node do not return them, so a build that only reads sections
misses them. **Every designer instruction is a requirement**, exactly like a colour or a font size.
Collect all four kinds before P2:

1. **Figma comments.** Run `get_comments` on the file (one call covers it). Keep every
   **unresolved** comment anchored on, or positioned over, this page's frames (desktop and mobile)
   or the header/footer. If you can't tell where one belongs, keep it and mark it `ask`. Read the
   replies too: they often change the original request. Resolved comments are done; skip them.
2. **Notes on the canvas.** Run `get_metadata` on the **page/canvas** (e.g. `0:1`), not only the
   design frame. It lists the frame's siblings. Text layers, stickies, sections or frames named
   like *Note*, *Annotation*, *Dev*, *Info*, *Instruction*, *Interaction*, *Animation*, *Scroll*,
   *Hover*, or text set in a non-brand font (often Inter/grey) are designer notes. Read each one
   with `get_design_context` on **that note node only** (small). Dev Mode annotations shown in a
   section's `get_design_context` count too: copy them into the table when you see them.
   **When a user says "comments", they usually mean these annotations and canvas notes**, not
   only `get_comments` threads. An empty `get_comments` result never means "no instructions":
   annotations come back as `data-annotations` in `get_design_context`, so read them on every
   frame the user linked, and on the state frames beside it (e.g. a "Button States" board).
3. **Extra frames that are states, not sections.** Every other top-level frame on the page:
   loader/preloader, menu-open, dropdown, hover/active/focus, modal, popup, form success/error,
   cookie banner, sticky/scrolled header, empty states. Each one gets a row; none is "just a
   mock-up" unless the user says so.
4. **Prototype and motion.** Note any frame with prototype interactions (on click / hover /
   after delay / while scrolling, smart-animate). If a section's `get_design_context` reports
   motion or tells you to call `get_motion_context`, add a row; the motion itself is read in §3b.

**Two kinds of video: where it sits in Figma decides what it is.**

| Where the video is in Figma | What it means | What to do |
|---|---|---|
| A **link in a comment, annotation or note** | A **reference**: it shows how the block should move or animate. It is never shown on the site. | Download it **as it is, never compressed or resized** (full quality and frame rate are what make frame-by-frame timing accurate) into `docs/build-kit/ref-videos/<page-slug>/`, and study it frame by frame (below). |
| **Inside the block itself** (a layer with a video fill) | **Content**: the client wants this video shown in that block. | Download it, compress it, and load it into Payload through the seed script (Step 7b → "Videos"). |

Figma never hands over the file of a video placed in a block: its exports give only a still
photo of it. For a content video, ask the user for a link to the file (e.g. Google Drive) and
download that. Until it arrives, seed the still and list "video not yet supplied" in P7.

**Open every link in a note, comment or annotation (never skip).** A link ("See the reference",
"like this", `[Video]`, `[Website]`) *is* the instruction; the words around it are only a pointer.
For each one:

- **Video** (Google Drive, Loom, Dropbox, an attached `.mov`/`.mp4`): download it yourself, then
  step through it frame by frame. Ask the user before each download, naming the link. Never ask
  them to download it for you unless every route below has failed.
  1. **Download it as it is** (no compressing, resizing or trimming: only the extension may be
     fixed, step 2) into `docs/build-kit/ref-videos/<page-slug>/<section>-<what>.<ext>`
     (gitignored: these files run to hundreds of MB).
     - *Google Drive* (`drive.google.com/file/d/<ID>/view…`): take `<ID>` from the URL and run
       `curl -sSL -o <file> -w "%{http_code} %{content_type}\n" "https://drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t"`.
       This works when the file is shared as "Anyone with the link". If a Drive connector is
       connected, `get_file_metadata` + `download_file_content` also reach files shared only
       with the user.
     - *Loom, Vimeo, YouTube, Dropbox*: `yt-dlp -o <file> "<url>"` (`brew install yt-dlp` if
       missing). A direct `.mp4`/`.mov` link: plain `curl -sSL -o <file> "<url>"`.
  2. **Check it is a video**, not a sign-in page: `file <file>` and
     `ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of compact <file>`.
     An HTML result means the file is private: tell the user straight away and ask them to set
     it to "Anyone with the link" or to connect the Drive connector. Fix the extension to the
     real format (Drive often serves a `.mov`).
  3. **Look at it, in the scratchpad.** Make a contact sheet first to see the whole sequence
     (`ffmpeg -i <file> -vf "fps=1/3,scale=480:-1,tile=4x3" -frames:v 1 contact.png`), then
     extract only the transition at full rate (`ffmpeg -ss <start> -to <end> -i <file> -vf fps=30 frame_%03d.png`).
     Note what moves, direction, distance, duration, delay, easing, stagger.
  4. **Record** the full URL *and* the local path in the References column. If the video shows
     options the note doesn't choose between (e.g. a picker of transition styles), that is a
     conflicting reference: ask the user (below).
- **Website**: open it in the browser (Claude in Chrome), find the element, trigger the
  behaviour, and measure it with `pnpm motion:probe <url> --selector "<css>" --trigger <t>`
  (frame-by-frame timing, curve, distances and the site's own CSS / GSAP values, whatever library
  it uses; `agents/animation-agent.md` in the kit → step 1).
- **Can't open it** (private file, the site blocks automation, no browser tool): say so to the user
  **straight away**, name the link, and ask for access or a screen recording. Never fall back to
  a guessed timing silently.

**A note with both a video and a website: each one has its own job.**

| Source | Use it for |
|---|---|
| The **note's words** | What to copy, and what to change ("half the speed", "2°"). A change with a number applies on top of whatever you measure; a softening word without one ("more subtle") changes nothing until the user gives a number (traps below). |
| The **video** | *Which* animation the designer means (a site has many) and *what* happens, in order: what moves, which way, in what sequence. Timing from frames is only approximate (at 60 fps, 30 frames = 0.5 s). |
| The **website** | The *exact* values: duration, easing, distance, delay, stagger, and the scroll point where it starts, read from the computed styles or the site's scripts while triggering it the same way as in the video. |

Build from the website's values, shaped by the video's sequence, then apply the note's changes.
**If the video and the website disagree** (the site has usually changed since the recording),
**the website wins**. No need to ask. Write the difference and "website used" in the row's
References column, and mention it in the hand-over.

**Four traps that made Home's motion differ from its references (2026-12-14; the animation agent has
the same list in its step 1c):**

- **A softening word without a number** ("more subtle", "less dramatic", "slower"): copy the
  reference **at full strength**. Never pick a fraction yourself. Write in the row "note says
  '<words>'; built as the reference, no number given" and list it in the hand-over so the user
  can give a number. Only a number in the note ("half the speed", "2°") changes the measurement.
- **A video that shows several options** (a picker of styles, a before/after): first look for the
  one that is **selected or playing** in the video (a highlighted button, a marker) and build
  that. If none is clearly chosen, ask, and while waiting mark the row and the section's Status
  **`Provisional (not the reference)`**, so the stand-in can never pass as done.
- **A video with no website:** it is still measurable. Pull frames with `ffmpeg` (60 fps,
  greyscale, small) and track the moving thing per frame (an edge, a position, a brightness):
  the distances, drift and dimming as shares of the screen. Check whether the motion **follows
  the scroll** (it stops whenever the scroll stops in the recording) or **runs on a timer** (it
  keeps going at a steady pace): scroll-linked motion is built with `useScroll`/`useTransform`,
  never as a timed transition. Write the measured numbers in the row.
- **Only part of the motion copied.** Before building, write in the row a list of **everything
  that moves** in the reference (photo, text, each line of text, labels, lines, buttons, overlays)
  and measure each one; a row is `Done` only when every item on that list matches. On Home the
  photos were measured and the text was left on an old timed fade, so the user had to report it.

Record every URL **in full** in the notes table's **References** column, with what was measured
from each one. Later chats rebuild from this file, so a paraphrase like "video on the designer's
Drive" loses the reference for good.

**Conflicting references: stop and ask.** If two references disagree (a designer reference vs a
live site the user names, two annotations, a reference vs the static frame), list the
differences and ask the user which wins, per behaviour. Never pick one yourself, and never let a
later request silently overwrite a row that was built from a designer reference: write the
decision and who made it in the row.

Write them into the plan's **Designer notes & behaviour** table (P3), one row per instruction:

| # | Source | Node | What it asks (quote or close paraphrase) | References (full URLs, opened? what was measured) | Applies to | Phase | Status |
|---|---|---|---|---|---|---|---|
| N1 | comment | `12:34` | "Header turns solid after 80px of scroll" | — | header | header-footer | To do |
| N2 | canvas note | `12:90` | "Logos scroll on a loop, slow" | — | section 2 | animation | To do |
| N3 | frame | `12:77` Loader | Logo fade-in loader before the page | — | site-wide | animation | To do |
| N4 | comment | `12:55` | "Use the client's real photos here" | — | section 3 | ask | Asked |
| N5 | annotation | `12:60` | Link hover: "the line animates in like this" | `https://drive.google.com/file/d/…` opened: draws L→R, 500ms ease-out; `https://example.com/offers` opened: same, exits to the right | header | header-footer | To do |

**Phase** is where it gets built: `section` (in that section's build chat), `header-footer`,
`animation` (§3b), `content` (P7) or `ask` (raise with the designer or client before building).
**Status**: `To do`, `Done`, `Asked`, or `Won't do (reason, agreed with the user)`. `Asked` always says
what is asked, so a later chat can put the question to the user without the old conversation.
If P1b finds nothing, write *"P1b: no comments, notes, state frames or motion found"* in the plan,
so later chats know it was checked, not skipped.

**Show the notes table to the user before writing code**, with a line per reference link saying
whether it was opened. Building starts only after they confirm it is complete.

### P2 — Write the section inventory

| # | Figma section | Pattern name | Decision | Heading |
|---|---|---|---|---|
| 1 | Hero | `hero` | **Reuse** existing `hero` block | `h1` |
| 2 | About us | `image-with-content` | **New** block | `h2` |
| 3 | Our values | `cards-grid` | **New** block | `h2` |
| 4 | Testimonials (dark) | `image-with-content` | **Same as #2** + custom class `image-with-content-dark` | `h2` |
| — | Header / Footer | — | **Not a block.** Site-wide globals (`src/globals/Header.ts`, `Footer.ts`) and `layout.css`. If not built yet, build them **before the first section** (gate at the top). | — |

Decision rules (**first read `docs/build-kit/pages/BLOCKS.md`**: it lists every block built
*or planned* on any page, so a look-alike on another page counts even before its code exists;
compare the section's screenshot with the block's Figma reference node):
- **Reuse** when an existing block (in `src/blocks/` or planned in BLOCKS.md) has the same layout. Only content differs.
- **Custom class** when it is the same layout and only the styling differs (colours, spacing,
  borders, button style). See the note below. No field, no migration.
- **Variant** when the arrangement itself differs (image side, number of columns, element order).
  Add a `radio`/`select` field to the block; do not copy it.
- **Same as #n** when the layout appears twice on this page. Build it once.
- **New** only when no existing block fits.
- Only the first section (usually the hero) gets `h1`; all others `h2`.

> **Note: same layout, different look → always a custom class.** When a Figma section has the
> same layout as an existing block and differs only in colours, spacing, borders, radius, text
> colour, button style or similar styling, never add a field, a `theme` select or a new block. Use
> the **Custom CSS class** field every block already has (`src/fields/customClass.ts`):
>
> 1. Give each inner element the variant restyles a hook name with the pattern prefix
>    (`feature-panel-card`, `feature-panel-heading`). Hooks carry no styles, so the block's
>    default look does not change.
> 2. Write the variant in `css/layout.css` as `.<pattern>-<look> .<hook> { @apply … }`, with
>    Tailwind utilities and `@theme` tokens only. The file is unlayered, so it beats the
>    component's inline utilities **at every width**: restate each phone value the component
>    sets with `max-768:` (padding, gap, colour), or the phone frame comes out wrong.
> 3. Name classes by look, never by page: `feature-panel-light`, `feature-panel-tight`, not
>    `masai-mara-panel`. Keep colour and spacing in separate classes so each can be reused.
>    Never type Tailwind utilities into the field; only classes defined in CSS work there.
> 4. The CSS does nothing until the field holds the class: set it in the admin (and in the page's
>    seed script, if one exists), then publish. Record it in `docs/build-kit/pages/<slug>.md` (the
>    section's row and the P7 fill-in list).
>
> Worked example: Masai Mara section 7 is `featurePanel` with
> `feature-panel-light feature-panel-tight` (parchment panel, 12px gap), the default being the
> dark panel with 75px above.

### P2b — Responsive decisions (the widths Figma does not draw)

Figma usually draws two widths (1440 and 393); visitors use every width from 320 to 2560. For each
section, decide what happens at the widths without a frame, using §3c's ranges, and write it into
the plan's **Responsive decisions** table:

| # | Section | Wide (≥ 1440) | Laptop (1024–1439) | Tablet (768–1023) | Mobile (< 768) | Source |
|---|---|---|---|---|---|---|
| 1 | Hero | Photo full-bleed; text column keeps its Figma width | As desktop, heading steps down (`max-1440:`) | Text column full width | Figma mobile frame | Figma 1440 + 393; laptop/tablet: Assumption |
| 3 | Cards grid | 3 columns, full width | 3 columns, gap from 40 → 24 | 2 columns | 1 column (Figma) | Figma 1440 + 393; tablet: Assumption |

**Source** says where each decision comes from: a Figma frame, a designer note (`N3`), or
`Assumption`. Every `Assumption` is shown in P3 for approval and, where it changes the layout
(columns, order, hiding something), raised with the designer. A section with nothing to decide
still gets a row ("scales fluidly, no change").

### P3 — Confirm before building (always, in page mode)

Show the inventory, the field list for each **new** block, **the Designer notes & behaviour table
(P1b) and the Responsive decisions table (P2b)**, then **wait for approval**. A wrong split costs
much more to fix after the migration exists, and a note or decision missed here is easily lost
later.

Save it as `Status: Draft (waiting for approval)` before you ask, so nothing is lost. Once approved, the line
becomes `Status: Planned`. The plan is **`docs/build-kit/pages/<slug>.md`**: the inventory table plus a `Status` column
(`To do` / `Built` / `Blocked (<date>): <the question>` while a section waits for the user's answer), each section's Figma node IDs (desktop + mobile + any other frame), the field
list per new block, the Step 0 results under `## Project facts`, the **Designer notes & behaviour** table and the **Responsive decisions**
table. A plan without both tables (or a "nothing found" line for P1b) is incomplete. Later chats
read this file instead of the old conversation (§0 rule 5). In the same step, update
`docs/build-kit/pages/INDEX.md` (the page's Plan link, status `Planned`) and `pages/BLOCKS.md`
(each **New** block as `Planned`, and this page added to **Used on** for every block it reuses,
restyles or extends). After P4, hand over. If the header and
footer are not built yet (Step 0, item 8): *"Plan saved. Next: Build
the header and footer: <header link>, <footer link>"*. Otherwise: *"Plan saved. Next: Build the sections from docs/build-kit/pages/<slug>.md"*.

### P4 — Shared styles first

Before any section: colours, fonts, font sizes, the heading ladder and button styles come from
`docs/build-kit/DESIGN-TOKENS.md` (made by [FIGMA-TOKENS.md](FIGMA-TOKENS.md), run once per Figma file). Here,
only add what that file lacks: container X-padding, plus any value this page uses that the scan
didn't have. Put it in `@theme`, `base.css` (`.content` text styles, containers) and
`component.css` (`.btn-*`) **once**, and add it to `docs/build-kit/DESIGN-TOKENS.md`. Then every section
uses them.

**Wide screens: no page-width cap.** Never wrap a section, the header, the menu or the footer
(or the `.container-fluid*` classes) in a `max-w-<Figma width>` (e.g. `max-w-1440`). Content runs
the full screen width with Figma's side padding, at every width. Only an element Figma itself draws
narrower than its frame (a 721px text column, a 1160px link row) gets its own `max-w-*`.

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

### P6 — Migrations for the page

Each build chat already created and applied its own migration (Step 7), named for what it added,
e.g. `pnpm migrate:create add_about_sections_4_6`. P6 only confirms nothing is missing: read each
migration (no unintended `DROP`), and the drift gate (`pnpm check:migrations`) passes.

### P7 — The page's real content

Code ships the *blocks*; the page itself is **content in the database**. Locally the seed script
(Step 7b) has already built it from the Figma copy. P7 is the list of real content (client copy,
originals of the images and videos, real link targets) that replaces the placeholders, entered in
the admin on the environment where the client works:

1. `pnpm dev` → `/admin` → **Pages** → **Create new**.
2. Title + slug (`about` → `/about`; `home` is the landing page).
3. **Layout** → **Add block** in the Figma order → fill every field. Upload images to **Media**
   with real alt text (`.webp`, sizes from each field's description).
4. Fill the **SEO** tab — the boilerplate refuses to publish a page without it.
5. Save draft → check **Live preview** → **Publish**.

**Close the notes rows here.** Every row with Phase `content` goes on this list, and its Status becomes
`Done (in the real-content list)`. A page with a notes row still `To do` can never be Complete.

Claude lists, per block, exactly what to type and upload (text copied from Figma), so this is
copy-paste. How local content reaches staging is the clone's process (README → "Content & media",
e.g. `pnpm promote:staging`); ask Flux before running it.

### P8 — Check the whole page

Step 8 and Step 8b for the whole page, plus: exactly one `h1`; the first section's image uses
`SiteImage lcp`; spacing **between** sections matches Figma (each section owns its own `pt`/`pb`,
so gaps come from those, never from margins). Run Step 8b's full-page pass: `pnpm visual:shoot
/<slug> --all` (every §3c width, no sideways scroll at any of them), and compare the full-page
1440 and 393 shots with Figma's full frames. Then `/flux:qa <page>` checks it (the user does not).

**Do not QA twice what already passed.** The header and footer are checked with the first page
(they never had a QA yet), and after that only when the user asks or their code changed since their last QA. A section (or a block reused from
another page) that passed an earlier `/flux:qa` is skipped unless its files, or a shared file it uses
(shared CSS, tokens, shared components), changed since. Skipped items go in the QA report's
"Not checked" with the date they passed (the QA agent, step 0.4).

**Then mark the plan complete. Never delete it.** (With the commands, the QA agent does this.) When every row is Built, every notes row is
`Done`, `Asked` or `Won't do`, the migration is committed and the page is published, add one line
under the title of `docs/build-kit/pages/<slug>.md` (if notes rows with Phase `animation` are
still `To do`, the page is not complete: hand over the §3b prompt instead):

```md
Status: Complete (YYYY-MM-DD)
```

The file stays as the page's record: which block each section uses and each section's Figma node
IDs. Later fixes ("Fix a visual difference"), design changes and handovers start from it. If the
page is rebuilt later, change the line back to `Status: In progress`, then update the table and set
the line to Complete again with the new date.

---

## 3b. Animation & behaviour phase (after the sections)

Section chats build structure and looks; motion is built here, by the animation agent. With
`/flux:build-page`, a section's rows that have a reference video or website are built right after that
section, so each section is finished before the next one starts; every other row (no reference, or
for the whole page: loader, smooth scroll, header on scroll) is built in one pass after the sections. This phase is **not optional**: it runs whenever the
plan's notes table has a row with Phase `animation`, or the page has a loader/state frame. Prompt:
Rules E → "Animations and behaviour".

**A1 — Work list.** Read `docs/build-kit/pages/<slug>.md`: every notes row with Phase `animation`
that is still `To do`. If the plan has no notes table, run P1b first and add it; do not
guess from memory.

**A2 — Read the motion from Figma, per row.** Load the
`figma:figma-implement-motion` skill, then `get_design_context` on the row's node and, when it
reports motion, `get_motion_context`. For loader and state frames, read every frame of the
sequence. Note right away: trigger (load, scroll into view, scroll position, hover, click, delay),
what moves (opacity, translate, scale, clip), duration, delay, easing, stagger, loop. **Then open
every URL in the row's References column** (P1b → "Open every link") and measure from it: a
designer's video or reference site outranks Figma's own motion data and any default. Only when a
row has no reference and Figma gives no timing, use 300–600ms ease-out and write `Assumption:` in
the row; a row whose reference could not be opened is `Asked`, not an assumption.

**A3 — Build each kind the house way.**

| Kind | Build it with | Rules |
|---|---|---|
| Smooth scroll | The clone's smooth-scroll component (e.g. `src/components/site/SmoothScroll.tsx`, Lenis; Step 0 item 9). | One instance, mounted once in the front-end layout. Never a second scroll library. With no reference: Lenis's own defaults, touch screens keep their own scrolling. It stops while the menu is open, and the menu itself still scrolls (`data-lenis-prevent`). Not started under reduced motion. |
| Scroll reveal (fade/rise, staggered items) | The clone's reveal component (`FadeIn` / `TextReveal`, `motion` + `LazyMotion`). | Extend it with props (distance, delay, stagger) rather than writing a new one. |
| Page loader / preloader | A small client component in the front-end layout: an overlay **above** the server-rendered page. | Never gates rendering: the page and its LCP image load underneath. The overlay finishes on its own with CSS (stuck loaders are impossible, even with JS off), keeps the Figma timing but no longer than ~1.5s, shows once per session (`sessionStorage` in `try/catch`), is skipped under reduced motion, and is `aria-hidden`. Tell the client it delays what visitors see first. |
| Marquee / auto-scrolling strip | CSS `@keyframes` on `transform`, content duplicated once for a seamless loop. | Pauses on hover/focus; static under reduced motion. |
| Header on scroll (solid, shrink, hide/show) | One small client hook that sets a `data-*` attribute; CSS does the styling. | Passive scroll listener or IntersectionObserver; no layout shift. |
| Hover / press / open-close states | CSS transitions in the component (`group-hover`, `data-state`). | From the state frames; every button keeps its `.btn-*` hover (Rules B 12). Toggles were already made smooth in the section chat (Step 5); here, match their timing to Figma's motion. |
| Anything else (parallax, pinning, text splits, cursor, page transitions) | Motion (`useScroll` / `useTransform`, `layout`) + CSS (`position: sticky` for pinning), translated from the reference with the table in the kit's `agents/animation-agent.md` → step 2. | Never ask because the reference uses another library (GSAP, Webflow, Framer…), and never add its library: rebuild the motion in ours from its values. |

For every kind: animate `transform` and `opacity` only (Rules B 18); under
`prefers-reduced-motion: reduce`, content is shown at once and does not move; the LCP element
(hero heading/image) is never wrapped in a reveal; `'use client'` stays in the smallest wrapper,
never on a whole section.

**A4 — Verify and record.** `pnpm lint`, the code-rules test (Step 8), then `pnpm preview` (real caching).
Mark each row `Done` (with the file that does it), or `Asked` / `Won't do` with the reason.
Re-run Step 8b on the sections that gained motion: `visual:shoot` uses reduced motion by default,
which must show the same final layout as Figma; `--motion` shoots with the animations on, to
check the settled end state. Motion was added on top of verified layouts, so any difference now is
a motion bug. Screenshots do not check motion: for every row with a reference, measure ours and
the reference the same way and compare them (`pnpm motion:probe` on both, then
`pnpm motion:probe --compare <ref> <ours>`; `agents/animation-agent.md` in the kit → step 4), and write the comparison in
the row. The user judges the motion itself (timing, feel) in the browser. Then P8's "mark the
plan complete" applies.

---

## 3c. Between and beyond the frames (every screen width)

Figma draws a few widths; the site must look designed at all of them. Step 8b compares Figma's
widths pixel for pixel; every other width is checked against the rules below.

**Widths checked** (`pnpm visual:shoot <path> --all`): 320, 375, 393, 430, 768, 834, 1024, 1280,
1366, 1440, 1536, 1920, 2560.

**Breakpoints** come from `@theme` only: `max-1440:`, `max-1280:`, `max-1024:`, `max-768:`.
Tailwind's `max-N:` means *narrower than N*, so the Figma 1440 frame's values are the unprefixed
classes, a `max-1440:` step applies from 1439 down, and the 393 frame's values are `max-768:`. A
prefix that is not in `@theme` (e.g. `max-1199:`) generates no CSS and gives no error: add the
breakpoint to `@theme` first (Rules B 10).

| Range | Rules |
|---|---|
| **Wide (above the Figma desktop width: 1536, 1920, 2560)** | Section backgrounds, full-bleed photos and colour bands span the whole screen. Content spans the screen too, with Figma's side padding: no page-width cap (P4). Text never runs wider than in Figma, and font sizes do not grow past desktop. Full-bleed images use `object-cover` + the focal point: check the subject is not cropped at 2560 × 1440 or at short, wide viewports. |
| **Laptop (1024–1439: 1280, 1366)** | The desktop layout, fluid: columns keep their count and shrink. Where a 1440 value no longer fits (a large heading, a wide gap, big side padding), step it down with `max-1440:` / `max-1280:` towards the next Figma frame, and record the step in P2b. Nothing touches or overlaps that does not in Figma. |
| **Tablet (768–1023: 768, 834)** | The layout decided in P2b for this range (e.g. 3 columns → 2, side-by-side → stacked). Never leave a desktop layout squeezed into 768, and never show the 393 layout stretched to 1000. |
| **Mobile (320–767: 320, 375, 393, 430)** | The Figma mobile frame at 393. At 320 nothing overflows or clips: long words wrap (`break-words` on headings when a single word is wider than 320), buttons may go full width, and the side padding stays. |

**At every width:**
- No sideways scroll (`visual:shoot` reports it and fails).
- No text overflowing, clipped or hidden behind another element; no orphan buttons on their own row unless Figma has them.
- Images keep their aspect ratio and focal point; no stretched or letterboxed images.
- Tap targets at least 44 × 44px below 1024; the nav, menus and dropdowns work at every width.
- Layouts are content-driven (Rules B 7–8), so longer real content (P7) grows the section rather than overflowing it.

---

## Step 0 — Orient yourself in this clone (2 minutes, once per session; in page mode, before P1)

Each client boilerplate is near-identical, but confirm before writing code:

1. **Section folder:** `ls src/components/*/sections` → use the existing one
   (e.g. `src/components/elewana/sections/`). If none exists, create `src/components/<client>/sections/`.
2. **Theme file:** open `src/app/(frontend)/styles.css`. Find the `@theme {}` that holds the
   breakpoints, colours and `--spacing: 1px`. (On some clones it is imported from
   `css/styles.css`.) That is "style.css" in the CSS rules below.
3. **CSS files:** find `base.css`, `component.css`, `layout.css`, `utilities.css` next to it.
4. **Containers:** `grep -n "container-fluid" <css folder>/*.css` → note the existing px steps.
5. **Text utility:** check whether the theme defines `@utility text-*` (integer px sizes such as
   `text-16`). If not, every size needs a `--text-*` token in `@theme`.
6. **Biome:** check `biome.json` → `files.includes`. If the section folder and CSS folder are
   excluded (`!src/components/<client>`), your attribute-per-line layout is kept as written.
   If not, Biome reformats JSX on commit. Do not fight it, and do not edit `biome.json`.
7. **Existing patterns:** `ls src/blocks` and `docs/build-kit/pages/BLOCKS.md` (planned blocks too) — reuse an existing block if the Figma section is the same
   layout pattern. Styling-only differences are a custom class (P2 note); a different arrangement
   is a `select` field on the existing block. Neither is a new block.
8. **Header and footer:** `ls src/globals` → are there `Header.ts` and `Footer.ts`, and do the
   site's header and footer components render this client's Figma design? The starter's plain
   `SiteFooter` and a missing header both count as **not built**. If not built, stop: the
   header-and-footer gate at the top applies, and no section starts until they are done.
9. **Lenis smooth scroll:** the user decides this once, during setup. Read the answer in
   `docs/build-kit/DESIGN-TOKENS.md` → "Project choices", and don't ask again.
   - **Yes:** if `grep -n '"lenis"' package.json` finds nothing, run `pnpm add lenis` (exact pin via
     `.npmrc`) before the site's first section is built (with the commands: once its plan is approved),
     and commit `package.json` + `pnpm-lock.yaml` with the section.
   - **No:** carry on without it.
   - **No answer there** (a project set up before setup asked this): `lenis` already in `package.json`
     counts as yes. Otherwise **ask the user**. Write the answer there either way. Never install it
     without a yes.

   Lenis is browser-only, so it does not count toward the Worker bundle. Wire it in a client component
   and leave native scrolling under `prefers-reduced-motion: reduce`. Installing it changes nothing by
   itself: on a yes, the plan gets a notes row for it in `pages/header-footer.md` (Phase `animation`,
   applies to the whole site), unless `SmoothScroll` is already in the front-end layout. §3b builds it.
10. **Section base:** `ls src/blocks/pageBlocks.ts src/components/blocks/RenderBlocks.tsx`. A fresh
   starter has neither: write "Section base: missing" in the project facts. The first section's build
   makes it (Step 0b).

---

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
   Links Figma does not give are `#`.
   **Videos** (a layer with a video fill: `get_design_context` may show nothing for it, so check
   the fills, as in "Overlays: never miss one" above): Figma never hands over the video file itself. Its
   exports give only the poster still. Seed the real video like this:
   1. **Get the source.** Ask the user for a link to the video file (a Drive link is fine). Do
      not use a video linked in a comment or annotation: that is a reference, not content (P1b →
      "Two kinds of video"). Until it arrives, seed the poster
      still as an image, and add "video not yet supplied" to the P7 list.
   2. **Download it** exactly as for a reference video (P1b → "Open every link"), into
      `docs/build-kit/ref-videos/<page-slug>/` (gitignored: it is the untouched source).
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
- Placeholder content (Figma's lorem ipsum, a still where no video source was supplied) stays marked as such in
  the page plan's P7 list, for the client's real content to replace.

---

## Step 8 — Verify

```bash
pnpm lint            # Biome (CI runs the same check)
pnpm dev             # http://localhost:3000/<slug> shows the seeded page (Step 7b)
pnpm exec vitest run --config ./vitest.config.mts tests/int/discipline.int.spec.ts   # code-rules test (read / image / platform seams)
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

## Rules C — Where your rules meet the boilerplate (who wins)

| Your rule | Boilerplate constraint | Do this |
|---|---|---|
| Raw `<img>` with width/height/loading/decoding | CI fails any direct `next/image` and pages must use `SiteImage` (`tests/int/discipline.int.spec.ts`) | Use `SiteImage`. It outputs the same `<img>` attributes and handles CMS URLs and focal points. |
| `<link rel="preload">` / `<script defer>` in `<head>` | Next.js owns `<head>` | `SiteImage lcp`, `next/font`, `next/script`. |
| No inline styles | Focal point is applied by CSS `object-position` (no Sharp on Workers) | Allowed only inside `SiteImage`. |
| Attributes each on own line | Biome formats staged files on commit | Kept if the folder is excluded in `biome.json`; otherwise accept Biome's layout. |
| "style.css" `@theme` | Clone keeps it in `src/app/(frontend)/styles.css` (or an imported `css/styles.css`) | Edit that `@theme`. It is the build team's reskin area. |
| Breakpoint list | The clone may already have extra steps (e.g. `767`, `1023`) | Keep them; add, never rename. |
| Images in `/assets/images` | Editor-changeable images live in the Media collection (R2) | `/public/assets/` only for fixed design assets; content images are upload fields. |

### Breaking a rule: log it

When matching Figma needs a section to break any rule in this guide (Rules A–D, §0–§3: a custom
variant or CSS beyond `@theme`, a fixed `w-*`/`h-*`, a `[]` value, an inline style, a skipped step),
add an entry to `docs/build-kit/RULES-ADJUSTMENTS.md` in the same change. If the file doesn't
exist (a new client), create it first with this heading and table:

```markdown
# Rules adjustments

Every place this site departs from a rule in COMPONENT-GUIDE.md (Flux kit), with the reason.
One `RA-n` entry each; never delete an entry, mark it `Withdrawn` instead.

| # | Date | Rule | What this site does instead | Why | Where |
|---|---|---|---|---|---|
```

Number entries `RA-1`, `RA-2`… in order. Name the rule, what the site does instead, why (with the
Figma node), and the files. Mention new entries in the hand-over. Never delete one: mark it
`Withdrawn` with the date when the exception is removed.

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
- [ ] Local screenshots at each Figma width compared side by side with Figma; no differences left (or each one agreed with the user).
- [ ] Checked at every §3c width (`--all`): matches the P2b row, no sideways scroll, no overflow or clipping.
- [ ] No page-width cap (P4): at 1920 and 2560 the section spans the screen with Figma's side padding; only elements Figma draws narrower (text columns) keep their own `max-w-*`.

**Checks**
- [ ] `pnpm lint` and the code-rules test (Step 8) pass. Never the full `pnpm test:int`: it wipes local users.

---

## Rules E — Prompt templates

**Shortcut commands** (the usual way; each one follows the steps below and needs no link)

| You want | Type | What happens |
|---|---|---|
| Set up a new client's design (tokens, CSS, page map) | `/flux:setup <figma link>` | The setup agent prepares the project, then runs FIGMA-TOKENS.md T1–T8, stopping for your decisions; `/flux:setup` continues, `/flux:setup refresh` rescans |
| A whole page | `/flux:build-page <page>` | Finds the page in `pages/INDEX.md`, reads its plan and builds **everything not done yet in one run**: header/footer if missing (their plan needs your approval too) → plan (stops for P3 approval) → every section → P6 to P8 → animation → QA. Stops early only for a closed gate, a plan approval or a question that blocks the next step |
| See where things stand | `/flux:build-page` | Summary of `pages/INDEX.md` and the suggested next page |
| Pick up new or changed Figma pages | `/flux:build-page refresh-map` | FIGMA-TOKENS.md → T8 "Refresh" |
| Only some sections | Select them in Figma → `/flux:build-section`, or `/flux:build-section <page>: <names>` | Stops and builds nothing if the header and footer are not built yet (use `/flux:build-page <page>` for those). Otherwise plans just those sections if needed (P3 approval still applies), builds them, leaves the rest `Later` |
| Fix a built section | Select it in Figma → `/flux:fix-section <what is wrong>` | Fixes it and re-checks every page that uses the same block (`pages/BLOCKS.md`) |
| Build or fix animations from references | `/flux:fix-animation <page>` (every animation row still To do), or `/flux:fix-animation <page> <row or section> [reference URL] [what to change]` | Measures the reference video/site with `pnpm motion:probe`, rebuilds it in our library whatever the reference uses, compares ours with it until they match, and has `qa-motion-checker` confirm |

The prompts below still work, and are what the commands do underneath.

**One section**

```
Build the section in this Figma frame: <figma link>
Follow COMPONENT-GUIDE.md (section mode).
Pattern name: <e.g. image-with-content>   (or: "suggest one")
Editable fields: <list, or "decide from the design">
Heading level: <h1 | h2>
Interactive: <none | slider | accordion | tabs>
```

Claude shows the field map (Step 2) for approval **before** writing code when the section has more
than ~8 fields or any relationship field; otherwise it builds straight through and reports the
migration name and any assumptions.

**Whole page**

```
Build this page: <figma link>
Follow COMPONENT-GUIDE.md (page mode).
Page slug: <e.g. about>
Mobile frame (if separate): <figma link>
```

Claude always stops after P3 with the section inventory, the notes table and the responsive
decisions, and waits for approval. It saves them to `docs/build-kit/pages/<slug>.md`, finishes
P4, and hands over.

**Header and footer** (first, if they are not built yet: no section starts before them)

```
Build the header and footer: <figma link to header>, <figma link to footer>
Follow COMPONENT-GUIDE.md.
```

**Build the sections** (only once the header and footer are built)

```
Build the sections from docs/build-kit/pages/<slug>.md   (or: sections <4–8>)
Follow COMPONENT-GUIDE.md (page mode, P5, Step 8b for each).
```

**Finish the page** (after every row is Built)

```
Finish the page in docs/build-kit/pages/<slug>.md: P6 migration and P7 admin fill-in list.
```

**Animations and behaviour** (after the sections; whenever the plan's notes table has
`animation` rows or the page has a loader/state frame)

```
Build the animations and behaviour from docs/build-kit/pages/<slug>.md
Follow COMPONENT-GUIDE.md (§3b).
```

Once the page is published and checked (P8), Claude marks the plan `Status: Complete (<date>)`.
At the end Claude reports: blocks reused, blocks created, the migration name, and the admin
fill-in list (P7).

**Fix visual differences** (one or several; list each on its own line)

```
<Section / element> does not match Figma: <figma node link>   (at <width>px, if it is width-specific)
Figma CSS: <paste from Dev Mode, if you have it>
File: <path, if you know it>
```

Claude fixes each one, then re-runs Step 8b on the sections it touched.
