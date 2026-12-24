# Figma tokens first — one scan for the whole design

Before building any section, collect the design's shared styles **once**: colours, font families,
font sizes, the H1–H6 heading ladder and every button style. Then every page and section reuses
them instead of reading them out of Figma again.

**How to use it:** share the link of **every** Figma file the site uses (one or several) and say
`Extract tokens following FIGMA-TOKENS.md`.

## The gate: tokens first, then build

**No section or page build starts until all five boxes are ticked.** The boxes live in the
"Checklist" block at the top of `docs/build-kit/DESIGN-TOKENS.md`. Claude ticks each one as the step finishes.

- [ ] **1. Files listed:** every Figma file for the site is in the Sources table, with its link and
      the pages that are the real design.
- [ ] **2. Pages scanned:** every listed page has been scanned (Script B).
- [ ] **3. Flags decided:** every flagged value is decided (keep or merge), with the reason written down.
- [ ] **4. CSS written:** colours, fonts, sizes, H1–H6 and buttons are in the CSS files.
- [ ] **5. Record complete:** `docs/build-kit/DESIGN-TOKENS.md` holds the final lists and the Sources table.

**Before any build** (COMPONENT-GUIDE, section or page mode), Claude checks:

1. Does `docs/build-kit/DESIGN-TOKENS.md` exist? If not, the gate is closed.
2. Are all five boxes in its Checklist ticked? If not, the gate is closed.
3. Is the Figma file being built listed in its Sources table? Compare the `fileKey` in the link.
   If not, the gate is closed for that file. Its tokens must be added first (see "Adding a Figma
   file later").

**If the gate is closed, Claude does not start the build.** It replies:

> Design tokens are not finished, so I haven't started the build.
> Missing: step <n> — <what is missing>.
> Please complete this first: run `/flux:setup <figma link>` (or `/flux:setup` to continue
> where it stopped).

Skipping the gate is allowed only when the user explicitly says so. Then log it in
`docs/build-kit/RULES-ADJUSTMENTS.md` as an `RA-n` entry, as with any relaxed rule.

## In short (for the developer)

| Step | Who | What happens |
|---|---|---|
| 1 | You | Sign in to the Figma connector (claude.ai → Settings → Connectors) and share the link of every Figma file for the site. |
| 2 | Claude | Runs **Script A** once per file, all at the same time: lists each file's pages and any saved colour/text styles. Creates `docs/build-kit/DESIGN-TOKENS.md` with the Sources table and an unticked checklist. |
| 3 | You | Say which pages are the real design, per file. Skip pages like Cover, Archive, Old or WIP, because their leftovers would pollute the counts. |
| 4 | Claude | Runs **Script B** on each chosen page of every file, all at the same time. Each one returns a short table, not the design. |
| 5 | Claude | Merges all files into one report: colours, fonts, sizes, a proposed H1–H6 and buttons, with anything suspicious flagged and the file each value came from. |
| 6 | You | Decide the flagged items: keep a value, or merge it into the nearest one. |
| 7 | Claude | Writes the CSS once (`@theme`, headings, buttons), completes `docs/build-kit/DESIGN-TOKENS.md` and ticks the last box. The gate opens. |
| 8 | Claude, then you | Writes the page map (`docs/build-kit/pages/INDEX.md`: every page and its Figma frames) and an empty block list (`BLOCKS.md`). You check the page names and addresses. From then on, `/flux:build-page <page>` needs no Figma link. |

After that, section builds match each Figma value against `docs/build-kit/DESIGN-TOKENS.md` and
the CSS, so the same colour or size is always the same token across the site.

**Why a scan:** the scripts run *inside* Figma and read every layer's exact value, so nothing is
rounded or missed, and near-duplicates (`#2F2A26` vs `#2F2A27`) are flagged for a decision once,
instead of turning up as different tokens in different sections.

---

## For Claude: the procedure

`/flux:setup` runs these steps in order and resumes from the Checklist; the steps are the same
when asked in words.

### T1 — Set up

1. Load the `figma:figma-use` skill (required before any `use_figma` call). If the Figma MCP tools
   are deferred, load them in one `ToolSearch` call.
2. Get the `fileKey` from each link (`figma.com/design/<fileKey>/…`; for a branch link
   `…/branch/<branchKey>/…`, use the `branchKey`). Links with the **same** `fileKey` are the same
   file: keep one. The `node-id` in a link does not matter, because the scan reads whole pages.
3. If `create_session` exists, call it **once** with the first file's key and pass the same
   `sessionId` to every call, including calls on the other files.
4. If the Figma tools are refused, stop and ask the user to sign in to the Figma connector.
   Never fall back to `get_design_context` on whole pages.

### T2 — Script A (one call per file, all in one message)

Run [Script A](#script-a--file-overview) as it stands, once per file, with each call's own
`fileKey`. Send them in one message. Then:

1. Create `docs/build-kit/DESIGN-TOKENS.md` from the [template](#design-tokensmd-template) with the Sources
   table filled in (file name, link, `fileKey`, every page) and the checklist unticked.
2. Show the user the page list **per file** and ask **one** question: which pages are the real
   design? Write the answer in the Sources table (pages to scan / pages skipped) and tick box 1.
3. Note whether each file has saved colour or text styles, or variables. If it does, those names
   become the token names. If two files name the same value differently, flag it in T4.

### T3 — Script B (one call per page, all in one message)

Put each chosen page's ID into `PAGE_ID` and send all the `use_figma` calls, for **every page of
every file**, **in a single message**, each with its own file's `fileKey`. They run in parallel.
Never loop over pages in one script: it reloads the file each time. When every page has returned,
tick box 2.

Buttons are found by **shape**, not by layer name: designers often leave them as "Frame 106", or
name the *row* of buttons "Header CTAs". Tags, chips, pagination dots and form fields have the same
shape, so the `buttons` table includes them. Sort them into groups in the report (T4): only real
buttons go to `.btn-*`. A border width shown as `0 0 0.7 0px` is a bottom-only border, which means
an underline button.

Pages with many near-identical frames (microsites, one per property) can fill the 60-row limit.
The `dropped` rows are the least-used ones, so check whether a whole *theme* is hiding in them. The
ELE file, for example, has one accent colour per microsite.

### T4 — Merge and report

Merge rows with the same value across all pages **and all files**: add up the counts, and combine
the frame widths and token names. Keep a note of which file(s) each value came from. Then show the
user **one** report in this shape:

```
COLOURS (n)          value · used × · fill/stroke/text · saved name · frame widths · files · example layer
FONT FAMILIES (n)    family · weights used · files
FONT SIZES (n)       family style · size · line height · letter spacing · case · used × · widths · files · sample text
HEADINGS (proposed)  H1–H6 → desktop size / mobile size, with a sample text for each
BUTTONS (n)          name/variant · size · padding · radius · fill · stroke · label style · files
FLAGS                anything listed below
```

Flag, don't decide:
- **Values found in only one of several files.** A second file (a microsite or campaign design)
  may carry its own theme on purpose, or the designer may have drifted. Ask which. A deliberate
  theme becomes its own set of tokens or an accent variable, never a silent merge.
- **The same value under two saved names** in different files. Pick one name.
- Any value used **1–2 times**. It is usually a slip, like 15px next to 16px.
- **Near-duplicates:** colours that differ by only a few points in one channel (`#3E332F` and
  `#3E3330`), and sizes 1px apart in the same family.
- A colour that appears only at reduced opacity. It may be an existing colour at `/70` rather than
  a new token.
- **Values found only in mobile-width frames** (a colour, font family, weight or button style
  that no desktop frame uses). Desktop wins (GUIDE-PLAN P2b): propose the desktop value it stands
  in for and do not make a token of it, unless the user says it is meant. Font sizes are not
  part of this: a mobile-only size is the level's `max-768:` step.
- Button sets without a hover variant (ask what hover does).
- Fonts the project cannot load (licensed fonts without `.woff2` files).

### T5 — Propose H1–H6

Figma does not say which text is an H1, so propose a ladder and let the user confirm:

1. Heading candidates are the text styles in the heading font, or uppercase and display-weight
   text, at sizes above the body copy. Body copy is the most-used size in the body font. It goes to
   `.content p`, not the ladder.
2. **H1** is the hero heading: the largest heading at the desktop width, used about once per page.
3. Sort the rest by desktop size, largest first: **H2, H3 … H6**. If there are more than six sizes,
   the rarely used ones become `.title-*` size classes (see `base.css`), not extra levels.
4. **Mobile sizes:** match the same sample text in the narrow frame (393/375 widths). That gives
   each level's `max-768:` size. If there is no 1024 frame, the `max-1024:` step uses the next size
   down the ladder, and you say so as an assumption.
   **No narrow frame at all** (a desktop-only file): do not stop and do not invent sizes silently.
   Propose each level's `max-768:` size by stepping down the ladder until the level's longest
   sample word fits at 320, add every one to the report's flags ("mobile size proposed, no mobile
   frame"), and the user decides them before T6 like any other flag.

### T6 — Write the CSS (only after the user has decided the flags)

Read the existing `@theme` first. Reuse a matching token, and never add a second name for the same
value. Copy values **exactly, never rounded** (COMPONENT-GUIDE, HTML rule 16).

| From the report | Goes to | Rule |
|---|---|---|
| Colours | `@theme` → `--color-<name>` | Use the Figma style or variable name if there is one. Otherwise name the colour (`mocha`, `copper`). Never a hex or a role-only name like `primary-2`. A colour that only appears at reduced opacity is the base colour + `/70` in markup, not a new token. |
| Gradients | `@theme` → `--background-image-<name>` for surfaces only (glass panels, bands) | **Not for image/video overlays**: those are written inline in Figma's Dev Mode format, `bg-[linear-gradient(…)]`, when the section is built (COMPONENT-GUIDE §2b → "Overlays"). |
| Font families | `@theme` → `--font-<role>` (`display`, `body`, `kicker`…) | Add a system fallback stack. Self-hosted or licensed fonts are wired in `base.css`. |
| Font sizes | `@theme` → `--text-<px>` and `--text-heading-1…6` | Every size used, exact px. |
| Letter spacing | `@theme` → `--tracking-<role>` | Figma `6%` → `0.06em`. Figma px → em of its own size when it scales with the size, otherwise px. |
| Line height | `@theme` → `--leading-<role>` for % values; `leading-<px>` (the spacing scale) for the rest | `140%` → `1.4`. **Auto is not `normal`:** record each font's one-line height per size from `get_metadata` (13px Le Monde → 18) in DESIGN-TOKENS.md → "Auto line heights", and use `leading-<that px>`. `normal` follows whatever font the browser draws, so it breaks while a licensed font has no file (COMPONENT-GUIDE §2b → "Line height"). |
| H1–H6 | `base.css` heading block | One line per level: base size + `max-1024:` + `max-768:` (CSS rule 5), plus `h1…h6, .h1….h6`. |
| Body copy | `base.css` → `.content p` (and lists) | |
| Buttons | `component.css` → `.btn` + `.btn-<variant>` + `.btn-sm` | `.btn` holds what every button shares (font, case, tracking, `leading-none`, transition). Vertical padding = (Figma height − font size) ÷ 2, because Figma trims text to its cap height. Hover comes from the `State=Hover` variant. Every variant has a hover and a transition. |

When the user has answered every flag, write each decision and its reason into
`docs/build-kit/DESIGN-TOKENS.md` → Decisions, and tick box 3. Then write the CSS and tick box 4.

### T7 — Save the decisions

Complete `docs/build-kit/DESIGN-TOKENS.md`: the final colour list (name → value → where it's used), font
families, the size list, the H1–H6 table (desktop / 1024 / mobile) and the button list. Then tick
box 5 and tell the user the gate is open. Section builds (COMPONENT-GUIDE Step 1 and P4) read this
file instead of asking Figma for colours and fonts again. Then run T8.

### T8 — Write the page map

The scan has already walked every page, so list them now: `docs/build-kit/pages/INDEX.md`, one
row per **page of the website** (not per section), with its desktop and phone frame IDs. The
`/flux:build-page`, `/flux:build-section` and `/flux:fix-section` commands find pages through it, so the user
never has to paste a Figma link. Sections are **not** listed here: each page's sections are
listed in its own plan file when that page is planned (COMPONENT-GUIDE P1).

1. One read-only `use_figma` per scanned page (or Section, when the file keeps the whole site in
   Sections on one page): list its direct child frames → `id`, `name`, width, height.
2. A frame is a page when it is a full-width frame (the desktop or phone width) whose name reads
   like an address (`Home/`, `stay/rooms`, `media-hub/[slug]/ (template)`). Pair the desktop and
   phone frames by name. Menus, sticky-bar frames, button sheets and stray elements are noted
   under the group, not listed as pages.
3. Give each page a web address from its frame name (`Home/` → `/`, `stay/rooms` →
   `/stay/rooms`). Set every status to `Not started`; anything unclear (two frames with the same
   name, a phone frame without a desktop one, an unnamed frame) is `Ask` with the reason.
4. Frames of one group with the same size usually share one layout (twelve 1440 × 6792
   experience pages): note it above the group, so the first plan decides pages vs a collection
   with CONTENT-MODEL.md.
5. Pages skipped in T1–T3 go in a **Skipped** table with the reason.
6. Create `docs/build-kit/pages/BLOCKS.md`, empty, from the template below ("Page map and block list templates").
7. Show the map and ask the user to check it: names, addresses, `Skip` and `Ask` rows.

Templates and status values: "Page map and block list templates" below.

**Refresh** (`/flux:build-page refresh-map`, after the designer adds or changes pages): run steps 1–2
again and compare with the map. Add new pages as `Not started`; mark a page whose frame has gone
as `Ask (frame not found on <date>)`. **Never delete a row, reset a status, or overwrite a name,
address or `Skip` the user set.** Report what was added and flagged. If the Figma file itself
changed (a new link), match pages by frame name, show the matches and the misses, and change the
file key only after the user agrees.

### Adding a Figma file later

A new file (say, a microsites design arrives after the main site) closes the gate **for that
file** until its tokens are in:

1. Add it to the Sources table, then run Script A and Script B on **that file only**.
2. Report only what is **new or different** compared with `docs/build-kit/DESIGN-TOKENS.md`, and flag it.
3. After the decisions, add the new tokens to the CSS and to this file. Mark the file's row
   "complete" with the date.

The other files' tokens are not scanned again.

### When the design changes

Re-run Script B on only the changed page and compare it with `docs/build-kit/DESIGN-TOKENS.md`. Update the
"Scanned on" date in Sources.

### DESIGN-TOKENS.md template

```md
# Design tokens — <client>

Made by FIGMA-TOKENS.md. Section builds read this file; they never read colours or fonts
from Figma again.

## Checklist (the build gate: every box must be ticked)

- [ ] 1. Files listed: every Figma file below, with the pages that are the real design
- [ ] 2. Pages scanned: every listed page
- [ ] 3. Flags decided: every decision recorded below
- [ ] 4. CSS written: colours, fonts, sizes, H1–H6, buttons
- [ ] 5. Record complete: the lists below are final

## Sources

| Figma file | Link | fileKey | Pages scanned | Pages skipped | Status | Scanned on |
|---|---|---|---|---|---|---|
| <name> | <link> | <key> | <pages> | <pages> | scanning / complete | YYYY-MM-DD |

## Project choices
- Smooth scroll (Lenis): <yes / no / not asked yet>

## Colours
| Token | Value | Used for | From file(s) |

## Fonts
| Token | Family | Weights | Font files present? |

## Font sizes, letter spacing, line heights
| Token | Value | Used for |

## Headings (H1–H6)
| Level | Desktop | 1024 | Mobile | Line height | Sample |

## Buttons
| Class | Look | Hover |

## Decisions
| # | Flag | Decision | Reason |
```

### Page map and block list templates

**`pages/INDEX.md`** (one table per Figma page or Section; header text as below)

```markdown
# Page map

Figma file: **<name>**, `<fileKey>`, <link>
Mapped on <date>. Widths: desktop <w>, phone <w>.

Status values: `Not started` · `Planned` · `In progress (n of m built)` · `Built` · `Complete` ·
`Skip` (with the reason) · `Ask` (unclear: ask before planning).

Names, addresses and `Skip` belong to the user. The build commands update Plan (`[home.md](home.md)`) and
Status. Never delete a row.

## <Figma page or Section> (`<id>`)

| Page | Web address | Desktop frame | Phone frame | Plan | Status |
|---|---|---|---|---|---|
| Home | `/` | `1:2291` | `1:3286` | — | Not started |

## Skipped

| What | Frame | Why |
|---|---|---|
```

**`pages/BLOCKS.md`**

```markdown
# Block list

Every page section (block) of the site, so a layout is built once and reused. Check it before deciding any
section. Page plans add rows (`Planned`); section builds set them to `Built`. A ✓ after a page in "Used on"
means the block is built and checked on that page.

| Block (slug) | Looks like | Options (variants · custom classes) | Used on | Figma reference | Code | Status |
|---|---|---|---|---|---|---|
```

Keep the explanatory header of each file (who updates it, status values, what ✓ means) as it is here.

---

## Script A — file overview

Read-only. One call. Returns pages, saved styles and variables.

```js
// Script A: file overview (read-only). Pages, saved colour/text styles and variables.
const ONLY_COLLECTION = ''; // set to a collection name if the variable list is too large

const num = (n) => Math.round(n * 100) / 100;
const hex = (c) =>
  '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const pct = (o) => (o === undefined || o >= 1 ? '' : ` @${Math.round(o * 100)}%`);
const lh = (l) => (l.unit === 'AUTO' ? 'auto' : l.unit === 'PIXELS' ? `${num(l.value)}px` : `${num(l.value)}%`);
const ls = (l) => (l.unit === 'PIXELS' ? `${num(l.value)}px` : `${num(l.value)}%`);
const paint = (p) => (p.type === 'SOLID' ? hex(p.color) + pct(p.opacity) : p.type.toLowerCase());

const pages = figma.root.children.map((p) => [p.id, p.name]);

const colourStyles = (await figma.getLocalPaintStylesAsync()).map((s) => [s.name, s.paints.map(paint).join(' + ')]);

const textStyles = (await figma.getLocalTextStylesAsync()).map((s) => [
  s.name,
  `${s.fontName.family} ${s.fontName.style}`,
  `${num(s.fontSize)}px`,
  `lh ${lh(s.lineHeight)}`,
  `ls ${ls(s.letterSpacing)}`,
  s.textCase === 'ORIGINAL' ? '' : s.textCase.toLowerCase(),
]);

// Variables: the value in each collection's first mode. An alias shows as "→ <name>".
const collections = [];
const variables = [];
for (const c of await figma.variables.getLocalVariableCollectionsAsync()) {
  collections.push([c.name, c.modes.map((m) => m.name).join(' / '), c.variableIds.length]);
  if (ONLY_COLLECTION && c.name !== ONLY_COLLECTION) continue;
  const vars = await Promise.all(c.variableIds.map((id) => figma.variables.getVariableByIdAsync(id)));
  for (const v of vars) {
    if (!v || v.resolvedType === 'BOOLEAN') continue;
    const value = v.valuesByMode[c.defaultModeId];
    let shown;
    if (value && value.type === 'VARIABLE_ALIAS') {
      const target = await figma.variables.getVariableByIdAsync(value.id);
      shown = `→ ${target ? target.name : value.id}`;
    } else if (v.resolvedType === 'COLOR') {
      shown = hex(value) + pct(value.a);
    } else {
      shown = String(value);
    }
    variables.push([c.name, v.name, v.resolvedType.toLowerCase(), shown]);
  }
}

const out = { pages, colourStyles, textStyles, collections, variables };
// Keep the reply small: if the variable list is huge, return counts only and ask for one collection.
if (JSON.stringify(out).length > 60000) {
  out.variables = `${variables.length} variables, too many to return. Re-run with ONLY_COLLECTION set.`;
}
return out;
```

## Script B — scan one page

Read-only. Set `PAGE_ID`, then run one call per page, all in one message.

```js
// Script B: scan one page (read-only). Totals of colours, text styles and buttons.
const PAGE_ID = 'PASTE_PAGE_ID';
const BUTTON = /button|btn|cta/i; // layer names that mark a button; widen if buttons are named differently
let LIMIT = 60; // rows per table; anything cut is reported in `dropped`, never silently

const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
figma.skipInvisibleInstanceChildren = true; // skip hidden layers inside components (much faster)

const num = (n) => Math.round(n * 100) / 100;
const hex = (c) =>
  '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const pct = (o) => (o === undefined || o >= 1 ? '' : ` @${Math.round(o * 100)}%`);
const lh = (l) => (l.unit === 'AUTO' ? 'auto' : l.unit === 'PIXELS' ? `${num(l.value)}px` : `${num(l.value)}%`);
const ls = (l) => (l.unit === 'PIXELS' ? `${num(l.value)}px` : `${num(l.value)}%`);
const list = (set) => [...set].filter(Boolean).join(', ');

// A paint as one comparable string. Images and video are not colours, so they return null.
const paintKey = (p) => {
  if (!p || p.visible === false) return null;
  if (p.type === 'SOLID') return hex(p.color) + pct(p.opacity);
  if (p.type.startsWith('GRADIENT_')) {
    const stops = p.gradientStops.map((s) => `${hex(s.color)}${pct(s.color.a)} ${num(s.position * 100)}%`);
    return `${p.type.slice(9).toLowerCase()}-gradient(${stops.join(', ')})${pct(p.opacity)}`;
  }
  return null;
};

// Hidden layers don't count: a layer is shown only if it and every parent are visible. Memoised.
const shownCache = new Map();
const shown = (n) => {
  if (!n || n.type === 'PAGE') return true;
  if (!shownCache.has(n.id)) shownCache.set(n.id, n.visible !== false && shown(n.parent));
  return shownCache.get(n.id);
};

// Width of the top-level frame a layer sits in (1440 = desktop, 393 = mobile). This is how desktop
// and mobile sizes are told apart. Frames inside a Section count as top-level.
const widthCache = new Map();
const frameWidth = (n) => {
  if (!n.parent || n.parent.type === 'PAGE' || n.parent.type === 'SECTION') return Math.round(n.width);
  if (!widthCache.has(n.id)) widthCache.set(n.id, frameWidth(n.parent));
  return widthCache.get(n.id);
};

// Saved style / variable names behind a value (cached: each lookup is async).
const names = new Map();
const styleName = async (id) => {
  if (typeof id !== 'string' || !id) return '';
  if (!names.has(id)) names.set(id, (await figma.getStyleByIdAsync(id))?.name ?? '');
  return names.get(id);
};
const varName = async (id) => {
  if (!id) return '';
  if (!names.has(id)) names.set(id, (await figma.variables.getVariableByIdAsync(id))?.name ?? '');
  return names.get(id);
};

const tally = (map, key) => {
  let e = map.get(key);
  if (!e) map.set(key, (e = { key, count: 0, used: new Set(), tokens: new Set(), widths: new Set(), sample: '' }));
  e.count++;
  return e;
};

// 1. Colours: fills and strokes of shapes and frames, and text colours (added in step 2).
const colours = new Map();
const addPaints = async (paints, use, node, styleId) => {
  if (!Array.isArray(paints)) return; // figma.mixed
  for (const p of paints) {
    const key = paintKey(p);
    if (!key) continue;
    const e = tally(colours, key);
    e.used.add(use);
    e.widths.add(frameWidth(node));
    e.tokens.add((p.boundVariables?.color && (await varName(p.boundVariables.color.id))) || (await styleName(styleId)));
    if (!e.sample) e.sample = node.name;
  }
};
const shapeTypes = ['FRAME', 'COMPONENT', 'INSTANCE', 'RECTANGLE', 'ELLIPSE', 'POLYGON', 'STAR', 'VECTOR', 'LINE', 'BOOLEAN_OPERATION'];
for (const n of page.findAllWithCriteria({ types: shapeTypes })) {
  if (!shown(n)) continue;
  await addPaints(n.fills, 'fill', n, n.fillStyleId);
  await addPaints(n.strokes, 'stroke', n, n.strokeStyleId);
}

// 2. Text: every distinct font/size/line-height/spacing/case combination (per styled run).
const type = new Map();
const segFields = ['fontName', 'fontSize', 'lineHeight', 'letterSpacing', 'textCase', 'textDecoration', 'fills', 'textStyleId', 'fillStyleId'];
for (const t of page.findAllWithCriteria({ types: ['TEXT'] })) {
  if (!shown(t)) continue;
  for (const s of t.getStyledTextSegments(segFields)) {
    const key = [
      `${s.fontName.family} ${s.fontName.style}`,
      `${num(s.fontSize)}px`,
      `lh ${lh(s.lineHeight)}`,
      `ls ${ls(s.letterSpacing)}`,
      s.textCase === 'ORIGINAL' ? '' : s.textCase.toLowerCase(),
      s.textDecoration === 'NONE' ? '' : s.textDecoration.toLowerCase(),
    ].filter(Boolean).join(' · ');
    const e = tally(type, key);
    e.widths.add(frameWidth(t));
    e.tokens.add(await styleName(s.textStyleId));
    for (const p of s.fills) e.used.add(paintKey(p)); // text colours used with this style
    if (!e.sample) e.sample = s.characters.trim().slice(0, 40);
    await addPaints(s.fills, 'text', t, s.fillStyleId);
  }
}

// 3. Buttons, found by SHAPE, because designers rarely name them ("Frame 106"): a frame 20–64px
// tall with a short one-line label plus a fill, a border or an underline. Buttons that look the
// same are grouped, with sample labels. Component sets named like a button also list every
// variant (including hover). Tags and form fields match too; the report separates them.
const paints = (ps) => (Array.isArray(ps) ? ps.map(paintKey).filter(Boolean).join(' + ') : 'mixed');
const kidsOf = (n) => n.children.filter((k) => k.visible !== false);
const thin = (k) => ['LINE', 'RECTANGLE', 'VECTOR'].includes(k.type) && k.height <= 2 && k.width > 8;
const isButton = (n) => {
  if (n.height < 20 || n.height > 64 || n.width > 480) return false;
  const kids = kidsOf(n);
  const label = kids.find((k) => k.type === 'TEXT');
  if (kids.length > 3 || !label || label.characters.trim().length > 30 || label.characters.includes('\n')) return false;
  return BUTTON.test(n.name) || paints(n.fills) !== '' || paints(n.strokes) !== '' || kids.some(thin);
};
// Border width: one number, or "top right bottom left" when the sides differ (an underline
// button is usually a bottom-only border).
const strokeWidth = (n) =>
  typeof n.strokeWeight === 'number'
    ? `${num(n.strokeWeight)}px`
    : `${[n.strokeTopWeight, n.strokeRightWeight, n.strokeBottomWeight, n.strokeLeftWeight].map(num).join(' ')}px`;
const look = (n) => {
  const kids = kidsOf(n);
  const label = kids.find((k) => k.type === 'TEXT');
  const s = label.getStyledTextSegments(['fontName', 'fontSize', 'letterSpacing', 'textCase', 'fills'])[0];
  const line = kids.find(thin);
  return [
    `h ${num(n.height)}`,
    n.layoutMode && n.layoutMode !== 'NONE'
      ? `pad ${num(n.paddingTop)} ${num(n.paddingRight)} ${num(n.paddingBottom)} ${num(n.paddingLeft)}${kids.length > 1 ? ` gap ${num(n.itemSpacing)}` : ''}`
      : 'no auto-layout',
    `radius ${typeof n.cornerRadius === 'number' ? num(n.cornerRadius) : 'mixed'}`,
    `fill ${paints(n.fills) || 'none'}`,
    paints(n.strokes) && `stroke ${paints(n.strokes)} ${strokeWidth(n)}`,
    line && `underline ${paints(line.strokes) || paints(line.fills)} ${num(line.type === 'LINE' ? line.strokeWeight : line.height)}px`,
    (n.effects || []).filter((e) => e.visible).map((e) => `${e.type.toLowerCase()}${e.radius ? ` ${num(e.radius)}` : ''}`).join(', '),
    kids.some((k) => k.type !== 'TEXT' && !thin(k)) && 'has icon',
    `label ${s.fontName.family} ${s.fontName.style} ${num(s.fontSize)}px ls ${ls(s.letterSpacing)} ${s.textCase.toLowerCase()} ${paints(s.fills)}`,
  ].filter(Boolean).join(' · ');
};
const buttons = [];
for (const set of page.findAllWithCriteria({ types: ['COMPONENT_SET'] })) {
  if (!BUTTON.test(set.name)) continue;
  for (const v of set.children.slice(0, 24)) {
    buttons.push([`${set.name} / ${v.name}`, kidsOf(v).some((k) => k.type === 'TEXT') ? look(v) : `${num(v.width)}×${num(v.height)}`]);
  }
}
const looks = new Map();
for (const n of page.findAllWithCriteria({ types: ['FRAME', 'INSTANCE', 'COMPONENT'] })) {
  if (n.parent.type === 'COMPONENT_SET' || !shown(n) || !isButton(n)) continue; // variants are listed above
  const e = tally(looks, look(n));
  if (e.tokens.size < 4) e.tokens.add(kidsOf(n).find((k) => k.type === 'TEXT').characters.trim()); // sample labels
  e.widths.add(frameWidth(n));
}
for (const e of [...looks.values()].sort((a, b) => b.count - a.count)) {
  buttons.push([`×${e.count} "${[...e.tokens].join('" / "')}" (widths ${list(e.widths)})`, e.key]);
}

// Output: rows sorted by use, largest first. Shrink the limit until the reply is small.
const rows = (map, row) => [...map.values()].sort((a, b) => b.count - a.count).map(row);
const colourRows = rows(colours, (e) => [e.key, e.count, list(e.used), list(e.tokens), list(e.widths), e.sample]);
const typeRows = rows(type, (e) => [e.key, e.count, list(e.used), list(e.tokens), list(e.widths), e.sample]);
let out;
do {
  out = {
    page: page.name,
    columns: {
      colours: ['value', 'used ×', 'fill/stroke/text', 'saved name', 'frame widths', 'example layer'],
      type: ['style', 'used ×', 'text colours', 'saved name', 'frame widths', 'sample text'],
      buttons: ['variant, or ×count "sample labels" (widths)', 'look'],
    },
    colours: colourRows.slice(0, LIMIT),
    type: typeRows.slice(0, LIMIT),
    buttons: buttons.slice(0, LIMIT),
    dropped: {
      colours: Math.max(0, colourRows.length - LIMIT),
      type: Math.max(0, typeRows.length - LIMIT),
      buttons: Math.max(0, buttons.length - LIMIT),
    },
  };
  LIMIT -= 10;
} while (JSON.stringify(out).length > 60000 && LIMIT > 10);
return out;
```

**If something is `dropped`:** the cut rows are the least-used ones, usually one-offs. Say how many
in the report. Don't present the list as complete.
