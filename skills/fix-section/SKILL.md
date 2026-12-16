---
name: fix-section
description: Fix a built section so it matches Figma again. Usage `/flux:fix-section` (the section or element selected in Figma), or `/flux:fix-section <figma node link or section name> <what is wrong>`, optionally with a width and the Dev Mode CSS. Finds the section's block through docs/build-guide/pages/BLOCKS.md, fixes it, and re-checks every page that uses that block. Use when a built section looks wrong or the design changed.
---

# /flux:fix-section

> **Kit paths:** the shared guides are in `${CLAUDE_PLUGIN_ROOT}/guide/` (`COMPONENT-GUIDE.md`,
> `FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`): wherever this command names one, read it
> there. This client's own files are in `docs/build-guide/` (`DESIGN-TOKENS.md`,
> `RULES-ADJUSTMENTS.md`, `pages/`, `ref-videos/`). If `CLAUDE.md` has no
> `## Starter build conventions` section, the project is not set up: tell the user to run
> `/flux:setup` first, and stop.

Follows COMPONENT-GUIDE → Rules E "Fix visual differences" and Step 8b. This skill only finds what
to fix and what else the fix touches.

**Live page:** start with `node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open --once` from the project's
root. It shows the user who is doing what. Give every agent you start the description
`<Page>: <what>` (a section by its name in the plan, e.g. `Home: What's On`), because the page shows those words. If it fails, go on without it.

## 1. Find it

1. Node link / ID in the arguments, else a section name (matched as in `/flux:build-section`), else the
   current Figma selection (`use_figma`, read-only: `figma.currentPage.selection`). Nothing to go
   on: ask the user to select the element in Figma or paste its link.
2. Walk up to the page frame → its row in `docs/build-guide/pages/INDEX.md` → the plan file →
   the section's row (block, node IDs, notes).
3. Find the block in `docs/build-guide/pages/BLOCKS.md`: its code files and **Used on** pages.
   A section that is not `Built` yet is not a fix: suggest `/flux:build-section` instead.

## 2. Fix (in the section helper)

Make sure the site is running (start `pnpm dev` in the
background if `http://localhost:3000` does not answer; stop it at the end).

Start one **`flux:section-builder`** agent and wait for it. Give it, in full, the input
`/flux:build-page` → 2b lists (read it in `${CLAUDE_PLUGIN_ROOT}/skills/build-page/SKILL.md`), plus:

- **Fix:** what is wrong (the user's words, width, any Dev Mode CSS they pasted), or "none named:
  run Step 8b and fix every difference";
- **Used on:** every other page that uses the block (BLOCKS.md), with their paths.

The helper follows these rules (tell it so):

- Fetch the node fresh (`get_design_context` on the smallest node that shows the problem). Never
  fix from memory.
- **Shared block:** if the fix changes the block's own look (not just this page's content or
  custom class) and **Used on** lists other pages, the fix must not break them. Prefer a custom
  class or variant when only this page should change (P2 note). Say which was chosen.
- A changed field is a schema change: migration (Step 7) and seed update (Step 7b).
- Re-run Step 8b on the fixed section **and on that block on every other page in Used on**.

`STATUS: blocked`: ask the user its question, then start a new helper with the answer.

## 3. Check and record

Check the helper's report: Step 8b on the fixed section and on every other page in Used on. Add a
dated line to the section's row in the plan (what was wrong, what changed), and update BLOCKS.md
if options were added. Report what was fixed, at which widths it was checked, and any other page
that was affected.
