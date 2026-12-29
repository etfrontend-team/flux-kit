<!-- kit:added -->
# Component guide: working by hand

> One part of the component guide (the list of parts is at the top of `COMPONENT-GUIDE.md`). For people who work without the `/flux:` commands: §1 and Rules E. Agents read only "Fix visual differences", at the end, for a fix.
> Every rule is word for word as it was in the single guide; "this guide", "above" and "below" mean all the parts.

<!-- /kit:added -->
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
| Build or fix animations from references | `/flux:fix-animation <page>` (every animation row still To do), or `/flux:fix-animation <page> <row or section> [reference URL] [what to change]` | Measures the reference video/site with `pnpm motion:probe`, rebuilds it in our library whatever the reference uses, compares ours with it until they match, and has `qa-motion-checker` confirm (a small change to a built animation is left for the next QA to confirm) |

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

**Animations and behaviour** (after the section they belong to, or after all sections for the ones of the whole page; whenever the plan's notes table has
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
