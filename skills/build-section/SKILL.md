---
name: build-section
description: Build only some sections of a page from Figma, not the whole page. Usage `/flux:build-section` (builds what is selected in Figma), `/flux:build-section <page>: <section names>` (e.g. `/flux:build-section home: wellness tabs, events`) or `/flux:build-section <figma node link>`. Looks the page up in docs/build-guide/pages/INDEX.md, plans just those sections if needed, and builds them following the build guide. Use when the user wants one or a few sections built, not a whole page.
---

# /flux:build-section

> **Kit paths:** the shared guides are in `${CLAUDE_PLUGIN_ROOT}/guide/` (`COMPONENT-GUIDE.md`,
> `FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`): wherever this command names one, read it
> there. This client's own files are in `docs/build-guide/` (`DESIGN-TOKENS.md`,
> `RULES-ADJUSTMENTS.md`, `pages/`, `ref-videos/`). If `CLAUDE.md` has no
> `## Starter build conventions` section, the project is not set up: tell the user to run
> `/flux:setup` first, and stop.

Builds the chosen sections only. **All the rules live in
COMPONENT-GUIDE.md**; this skill
finds the sections and their page, then follows the guide for them. Never skip a guide step.

**Live page:** start with `node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open --once` from the project's
root. It shows the user who is doing what. Give every agent you start the description
`<Page>: <what>` (a section by its name in the plan, e.g. `Home: What's On`), because the page shows those words. If it fails, go on without it.

## 1. Gates

Same as `/flux:build-page` step 1: tokens gate, page map (`docs/build-guide/pages/INDEX.md`), Figma
connector + `create_session`. If the tokens or the page map are missing, point the user to
`/flux:setup` and stop. **Header and footer must be `Built`**
(`docs/build-guide/pages/header-footer.md`). If they are not, **stop: build nothing**, not even
the chosen sections. Tell the user the header and footer must be built first, and that
`/flux:build-page <page>` builds them (then carries on with the page).

## 2. Find the sections

Use the first that applies:

1. **Node links or IDs in the arguments:** use them.
2. **`<page>: <names>`:** match the page in INDEX.md (as `/flux:build-page` does), then match each
   name against the plan's section inventory (Figma section name or pattern, loosely). If the
   page has no plan yet, run `get_metadata` on its desktop frame and match against the bands.
   List anything you could not match and ask.
3. **No arguments:** read the current Figma selection (`use_figma`, read-only:
   `figma.currentPage.selection` → id, name, type). Nothing selected: ask the user to select the
   sections in Figma (shift-click for several) or name them.

For each node, walk up its parents to the page frame and find that frame in INDEX.md (desktop or
phone column). A node whose frame is not in the map: say so and ask (it may need
`/flux:build-page refresh-map`). Nodes from different pages are fine: group the work by page.
Show the list ("home §5 Wellness tabs `1:2688`, home §4 What's On `1:2648`") before going on.

## 3. Plan just these sections

Per page:

- **No plan file:** run P1 for the whole page (the split only, so the inventory is complete and
  repeats are seen), then P1b, P2 and P2b **for the chosen sections only**. Mark every other
  row `Later`. Then P3: show it and **wait for approval**; save the plan and run P4.
- **Plan exists, chosen rows unplanned (`Later`):** P1b, P2, P2b for those rows, then P3 approval.
- **Chosen rows already planned:** go straight to the build.

P2 checks `docs/build-guide/pages/BLOCKS.md` before deciding: a match there is Reuse, Custom
class or Variant of that block, never a second block. Videos follow P1b "Two kinds of video".

## 4. Build

Each chosen row, in page order, goes to the **`flux:section-builder`** agent, one at a
time, exactly as `/flux:build-page` → "2b. Sections go to the section helper" says (read it in
`${CLAUDE_PLUGIN_ROOT}/skills/build-page/SKILL.md`): Step 0 and P4 in this chat first, the site
running, one helper per row, its input written out in full, its report checked. The helper marks
the row `Built` only after Step 8b passes. If the chosen rows have notes with Phase `animation`, ask once: build their
motion now (§3b for these rows only) or leave them `To do` for the page's animation phase.

## 5. Records and hand-over

Update the plan file, INDEX.md (Plan link; status `In progress (n of m built)`) and BLOCKS.md (as
its header says). End with what was built, anything waiting on the user, and the next command:
more sections (`/flux:build-section …`) or the rest of the page (`/flux:build-page <page>`).
