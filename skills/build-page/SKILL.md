---
name: build-page
description: Build a whole page of the client site from Figma, start to finish in one run (header and footer first if they are not built yet), with no Figma link or instructions needed — it looks the page up in docs/build-guide/pages/INDEX.md and resumes from the page's plan file. Usage `/flux:build-page <page>` (e.g. `/flux:build-page stay`), `/flux:build-page` (show the map and suggest the next page) or `/flux:build-page refresh-map` (rescan Figma for new or changed pages). Use when the user asks to build, continue or finish a page from the Figma design.
---

# /flux:build-page

> **Kit paths:** the shared guides are in `${CLAUDE_PLUGIN_ROOT}/guide/` (`COMPONENT-GUIDE.md`,
> `FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`): wherever this command names one, read it
> there. This client's own files are in `docs/build-guide/` (`DESIGN-TOKENS.md`,
> `RULES-ADJUSTMENTS.md`, `pages/`, `ref-videos/`). If `CLAUDE.md` has no
> `## Starter build conventions` section, the project is not set up: tell the user to run
> `/flux:setup` first, and stop.

A thin driver over the build guide. **All the rules live in
COMPONENT-GUIDE.md**: this skill only
works out *what to do next* and *which Figma frame to use*, then follows the guide for that phase.
Never skip or shorten a guide step because this skill was used.

**Live page:** start with `node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open --once` from the project's
root. It shows the user who is doing what. Give every agent you start the description
`<Page>: <what>` (a section by its name in the plan, e.g. `Home: What's On`), because the page shows those words. If it fails, go on without it.

## 0. Arguments

- **No argument:** read `docs/build-guide/pages/INDEX.md`, show a short summary (pages per
  status) and suggest the next page: the one `In progress`, else the first `Not started` in the
  Primary group. Stop there.
- **`refresh-map`:** run FIGMA-TOKENS.md → T8 in its "refresh" form, report what changed, stop.
- **`<page>`:** match it against INDEX.md's Page or Web address columns (case and dashes
  ignored: `food and drink`, `food-and-drink`, `/food-and-drink` are the same). If two rows match,
  or none, list the closest rows and ask. Rows with status `Skip` or `Ask`: say why and ask
  before going on.

## 1. Gates (stop and report if one is closed)

1. **Tokens:** FIGMA-TOKENS.md → "The gate". INDEX.md's file key must be in DESIGN-TOKENS.md's
   Sources. If closed, don't set up the design here: say what is missing and tell the user to run
   `/flux:setup <figma link>` (or `/flux:setup` to continue a setup that stopped).
2. **Page map:** if `docs/build-guide/pages/INDEX.md` is missing, tell the user to run
   `/flux:setup`, which writes it, and stop.
3. **Figma connector:** load the Figma tools; if they are refused, tell the user to sign in
   (`/mcp`) and stop. Call `create_session` with the file key once.

## 2. Build the whole page in one run

**`/flux:build-page <page>` means the whole page.** One run carries the page through **every** stage
below that is not done yet, in this order, and goes straight on to the next stage when one
finishes. Never stop after one section, one stage or a "good point to pause": the work is done
when the page is `Complete` or a stop below applies.

Read the row's plan file (`docs/build-guide/pages/<slug>.md`, if any) and
`docs/build-guide/pages/header-footer.md`, skip the stages already done, and start at the first
that is not:

| # | Stage | Done when | Guide section |
|---|---|---|---|
| 1 | **Header and footer** (always first: no section is built before them) | header-footer.md is `Built` | COMPONENT-GUIDE top gate + Rules E "Header and footer" |
| 2 | **Plan:** P1, P1b, P2 (check `BLOCKS.md` first), P2b, P3 approval, then save the plan and run P4. Rows still `Later` are planned too, unless the user limited the scope | Every row has an approved decision | §3 P1–P4 |
| 3 | **Sections:** P5, **every** row with status `To do`, top to bottom, each one handed to the section helper (2b below) | Every row `Built` | §3 P5 + 2b below |
| 4 | **Migrations and content:** P6 migration check + P7 content list | Drift gate clean, P7 list written | §3 P6–P7 |
| 5 | **Animation & behaviour:** every notes row with Phase `animation` | Every notes row `Done`, `Asked` or `Won't do` | §3b, done by the **`flux:animation-agent`** (2c below) |
| 6 | **Whole-page check:** P8, then the **`flux:qa-agent`** (2c below: it checks, fixes and reports by itself; the user does not check; it skips the header, footer and sections that already passed QA and have not changed), then `Status: Complete (<date>)` | QA result ✅ or ⚠ (nothing broken left), plan marked Complete | §3 P8 + 2c below |

**The only reasons to stop before the page is Complete:**

- **A gate in step 1 is closed** (tokens, page map, Figma connector): report it and stop.
- **P3, plan approval:** show the plan and wait. Once approved, carry on with stage 3 in the same
  run, without being asked again.
- **A question only the user can answer that blocks the next step** (a conflicting reference, a
  missing private link). Ask it, and first finish everything it does not block: an open question
  about one section's animation never stops the other sections being built.
- **The user interrupts.** When they ask a question, answer it, then carry on from where the
  work stopped unless they said to stop. Never end the answer with "shall I carry on?"

Long work is not a reason to stop. Chats are summarised automatically and the plan file holds
every decision (COMPONENT-GUIDE §0 rule 5), so the run keeps going.

At the start, tell the user in one line which stage the run starts at and why. Videos follow P1b
("Two kinds of video"): reference videos into `docs/build-guide/ref-videos/<slug>/` as they are,
content videos through Step 7b → "Videos".

## 2b. Sections go to the section helper, one at a time

Stage 3 does not build sections in this chat. Each section is built by a new
**`flux:section-builder`** agent, which starts with a clean memory, builds that one
section (Steps 1–8b), records it and reports back. This keeps every section as sharp as the first,
however long the page. `/flux:build-section` and `/flux:fix-section` use the same rules.

**Before the first section:**

- Step 0 of COMPONENT-GUIDE is done in this chat (once), including the Lenis question (item 9):
  the helper cannot ask the user anything.
- P4 (shared styles) is done.
- The site is running: `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/`. If it does
  not answer, start `pnpm dev` in the background and wait for 200. Stop it at the end of the run
  (only the one you started).

**For each `To do` row, top to bottom:**

1. Start **one** helper and wait for it. Never two at once (they share the seed script,
   `RenderBlocks.tsx`, `pageBlocks.ts`, the migrations and the plan), and never in the background.
2. Give it, written out in full (it cannot see this chat):
   - **Guide folder:** `${CLAUDE_PLUGIN_ROOT}/guide`
   - **Page:** name, web address, plan file path
   - **Figma:** file key, Figma widths (INDEX.md "Widths:"), the Figma session ID from step 1
   - **Step 0 results:** section folder, CSS files, container classes, text utility, Biome
     setting, Lenis yes/no
   - **This section:** its plan row in full (pattern class, decision, block, desktop and phone node
     IDs, P2b decisions) and its designer-notes rows in full
   - **Shared files** it will touch, and the blocks already built on this page
3. Read its report:
   - `STATUS: built`: check the plan row now says `Built`, then update INDEX.md
     (`In progress (n of m built)`). Tell the user in one line: "§3 Events built (1440 ✓, 393 ✓)".
     Keep its LEFT-DIFFERENCES and RULE-ADJUSTMENTS for the hand-over.
   - `STATUS: blocked`: keep its question and go on with the next rows that don't depend on it.
     When no other row can go on, ask all the kept questions together. With the answer, start a
     **new** helper for that row and add the answer to its input.
   - No report, or the report doesn't match the files (the row is not `Built`): start a new helper
     for that row once more, then treat it as blocked.

## 2c. Animation and QA go to their agents

Same idea as the sections: a fresh agent does the work, this chat manages. **One agent that edits files
at a time**, in this order: section builders, then animation, then QA.

- **Stage 5:** follow `${CLAUDE_PLUGIN_ROOT}/skills/fix-animation/SKILL.md`, sections 1 to 4, for every
  row still `To do`.
- **Stage 6:** after P8, follow `${CLAUDE_PLUGIN_ROOT}/skills/qa/SKILL.md`, sections 3 and 4.

Keep both reports for the hand-over.

## 3. Keep the records (as each section and stage finishes)

- The plan file: as the guide says for the phase.
- `docs/build-guide/pages/INDEX.md`: the page's Plan link and Status (`Planned`,
  `In progress (n of m built)`, `Built`, `Complete`).
- `docs/build-guide/pages/BLOCKS.md`: as its header says (new `Planned` blocks after approval,
  **Used on** entries, `Built` after Step 8b).

## 4. Hand over

End with what was done, the `/flux:qa` summary (what it fixed, what is left, the report path), anything waiting on the user (approvals, private links, missing content
videos, conflicts), and the next command, e.g. *"Next: `/flux:build-page stay`"*. Never tell the user to start a new chat; the
next run resumes from the files, in this chat or any other.
