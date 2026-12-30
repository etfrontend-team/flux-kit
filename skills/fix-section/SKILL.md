---
name: fix-section
description: Fix a built section so it matches Figma again. Usage `/flux:fix-section` (the section or element selected in Figma), or `/flux:fix-section <figma node link or section name> <what is wrong>`, optionally with a width and the Dev Mode CSS. Finds the section's block through docs/build-kit/pages/BLOCKS.md, fixes it, and re-checks every page that uses that block. Use when a built section looks wrong or the design changed.
argument-hint: "[section name or figma link] [what is wrong]"
---

# /flux:fix-section

> **Kit paths:** the shared guides are in `${CLAUDE_PLUGIN_ROOT}/guide/` (`COMPONENT-GUIDE.md` and its parts
> `GUIDE-*.md`, `PLAN-FILES.md`, `FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`): wherever this command names
> one, read it there. This client's own files are in `docs/build-kit/` (`DESIGN-TOKENS.md`,
> `RULES-ADJUSTMENTS.md`, `pages/`, `ref-videos/`). If `CLAUDE.md` has no
> `## Starter build conventions` section, the project is not set up: tell the user to run
> `/flux:setup` first, and stop.

You are the **manager**: the build agent finds the problem, fixes it and checks it, and you talk to the user.
Read "The manager's rule" in `${CLAUDE_PLUGIN_ROOT}/skills/build-page/SKILL.md` first; it holds here too.
Never fix anything yourself, also not a one-line change.

**Live page:** start with `node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open --once` from the project's
root. It shows the user who is doing what. Give every agent you start the description
`<Page>: <what>` (a section by its exact name in the plan's Figma section column, up to any `:`, `(` or `,`, e.g. `Home: What's On`), because the page shows those words and highlights that section. If it fails, go on without it;
if it prints `STOP`, do what that says instead.

## 1. What to fix

Take it from the arguments: a section name (also "header" or "footer"), a Figma link, or nothing, which
means what is selected in Figma. A name that fits two sections in the plan files: ask which. Don't open
Figma: the agent does.

## 2. Fix (in the build agent)

Make sure the site is running (start `pnpm dev` in the background if `http://localhost:3000` does not
answer; stop it at the end).

Start one **`flux:section-builder`** agent with job `fix` and wait for it. The description is
`<Page>: <section>`, or `Fix: selected element` while the page is not known. Give it the input
`/flux:build-page` → "2b" lists, as far as you know it, plus:

- **Where:** the name, the link, or "what is selected in Figma"
- **Fix:** what is wrong (the user's words, width, any Dev Mode CSS they pasted), or "none named:
  run Step 8b and fix every difference"

It follows these rules (tell it so):

- Fetch the node fresh (`get_design_context` on the smallest node that shows the problem). Never
  fix from memory.
- **Shared block:** if the fix changes the block's own look (not just this page's content or
  custom class) and **Used on** lists other pages, the fix must not break them. Prefer a custom
  class or variant when only this page should change (P2 note). Say which was chosen.
- A changed field is a schema change: migration (Step 7) and seed update (Step 7b).
- Re-run Step 8b on the fixed section **and on that block on every other page in Used on**.
- Add a dated line to the section's record in the plan (`## Record` in the section's own file; in a plan
  that is one file, on the section's row): what was wrong, what changed. Update BLOCKS.md if options were added.

`STATUS: blocked`: ask the user its question (nothing selected, or not built yet: suggest
`/flux:build-section`), then start a new one with the answer.

## 3. Check and report

Before you accept its report, do the two checks in `${CLAUDE_PLUGIN_ROOT}/skills/build-page/SKILL.md`, section 3
(the plan check script, and the report's `READ:` line).
Then check its report: Step 8b on the fixed section and on every other page in Used on, and the dated line in
the plan. Something is missing: continue the agent and ask for it. Tell the user what was
fixed, at which widths it was checked, and any other page that was affected. When the page's plan has a
`QA:` line (it passed QA before this fix), add one line: "The build agent checked its own fix.
`/flux:qa <page>: <section>` has it checked by a fresh checker." Don't start that QA yourself. If its report has
`LESSONS-NEW`, add one line: "The agent learned <n> new lessons. `/flux:lessons` opens them." A line of `~/.claude/flux-kit/LESSONS-INBOX.md` marked ` (broken again ×3)` or more: add "This lesson is not working: <the line>", and suggest moving it into the agent's own steps or a check in the tool.

**The last line of your reply is the next command**, so the user always knows what to type: `Next: <command>` and a few plain words on what it does. One command, the most useful one, written out in full with the page or section name so it can be copied. Only when your reply ends with a question for the user is there no `Next:` line: the question stays last. Here: `Next: /flux:qa <page>: <section>` (a fresh check of the fix) when the page passed QA before; else `Next: /flux:build-page <page>` (carries on with the page), or the next page when this one is complete.
