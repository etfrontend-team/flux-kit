---
name: build-section
description: Build only some sections of a page from Figma, not the whole page. Usage `/flux:build-section` (builds what is selected in Figma), `/flux:build-section <page>: <section names>` (e.g. `/flux:build-section home: wellness tabs, events`) or `/flux:build-section <figma node link>`. Looks the page up in docs/build-kit/pages/INDEX.md, plans just those sections if needed, and builds them following the build guide. Use when the user wants one or a few sections built, not a whole page.
argument-hint: "[page: section, section | figma link]"
---

# /flux:build-section

> **Kit paths:** the shared guides are in `${CLAUDE_PLUGIN_ROOT}/guide/` (`COMPONENT-GUIDE.md` and its parts
> `GUIDE-*.md`, `PLAN-FILES.md`, `FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`): wherever this command names
> one, read it there. This client's own files are in `docs/build-kit/` (`DESIGN-TOKENS.md`,
> `RULES-ADJUSTMENTS.md`, `pages/`, `ref-videos/`). If `CLAUDE.md` has no
> `## Starter build conventions` section, the project is not set up: tell the user to run
> `/flux:setup` first, and stop.

Builds the chosen sections only. You are the **manager**: you talk to the user and run the agents, and you
never do their work yourself. Read "The manager's rule" in
`${CLAUDE_PLUGIN_ROOT}/skills/build-page/SKILL.md` first; it holds here too. All the build rules live in
COMPONENT-GUIDE.md and its parts, and the agents follow them.

**Live page:** start with `node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open --once` from the project's
root. It shows the user who is doing what. Give every agent you start the description
`<Page>: <what>` (a section by its exact name in the plan's Figma section column, up to any `:`, `(` or `,`, e.g. `Home: What's On`), because the page shows those words and highlights that section. If it fails, go on without it;
if it prints `STOP`, do what that says instead.

## 1. Gates

Same as `/flux:build-page` step 1: tokens gate and page map (`docs/build-kit/pages/INDEX.md`). If the tokens or the page map are missing, point the user to
`/flux:setup` and stop. **Header and footer must be `Built`**
(`docs/build-kit/pages/header-footer.md`). If they are not, **stop: build nothing**, not even
the chosen sections. Tell the user the header and footer must be built first, and that
`/flux:build-page <page>` builds them (then carries on with the page).

**The header and footer's animations (the menu, the header on scroll, smooth scroll) must be on before the
first section.** This command has no animation phase of its own, so do the check in `/flux:build-page` →
"2a" → "Their animations, right away" here: an animation row in `header-footer.md` that is still `To do`
goes to the animation agent before any section is planned or built.

## 2. Find and plan the sections

**`<page>: <names>`, and the plan's overview (`pages/<slug>.md`) has every one of them approved** (`To do`, or `Built`): nothing to
plan, go to 3. A row that is already `Built`: say so, and suggest `/flux:fix-section`.

**Anything else** (no plan yet, rows still `Later`, a Figma link, or no argument, which means what is
selected in Figma): start the **`flux:plan-agent`** with job `sections`, exactly as `/flux:build-page` → "2a"
says. Give it the names, the links, or "what is selected in Figma". It finds the sections and their page,
plans only those, and comes back for the approval. Sections of several pages are fine: it groups them by page.

- The description is `<Page>: plan of <n> sections`, or `Plan: selected sections` while the page is not known.
- It reports that nothing is selected: ask the user to select the sections in Figma (shift-click for
  several) or to name them.
- It reports a frame that is not in the page map: it may need `/flux:build-page refresh-map`.

## 3. Build

Each chosen row, in page order, goes to the **`flux:section-builder`** agent with job `section`, exactly as
`/flux:build-page` → "2b" says: two at a time when its four conditions hold, else one by one. You decide;
never ask the user which way to run. Each section (or round of two) gets its QA right after it is built, as
"2b" step 5 says. If the chosen rows have notes with Phase `animation`, their motion is
built right after each section, before its QA, as "2b" step 4 says: do not ask. Only when the user said
"no animation" or "look only" are they left `To do` for the page's animation phase.

## 4. Records and hand-over

Check the records as `/flux:build-page` section 3 says. End with what was built, anything waiting on the user, and, as the very last line, the next command
with a few plain words on what it does: *"Next: `/flux:build-page <page>` (builds the rest of the page)"*, or
more sections (`/flux:build-section <page>: <sections>`). Only a reply that ends with a question for the
user has no `Next:` line.
