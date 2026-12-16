---
name: setup-design
description: Set up a client's design once, before any page is built — reads the colours, fonts, sizes, headings and buttons from Figma, writes them into the CSS and docs/build-kit/DESIGN-TOKENS.md, and writes the page map (docs/build-kit/pages/INDEX.md) and an empty block list (BLOCKS.md). Usage `/flux:setup-design <figma link>` (start, or add another Figma file), `/flux:setup-design` (continue where it stopped) or `/flux:setup-design refresh` (rescan after the designer changes colours, fonts or pages). Use when starting a new client, when the design-token gate is closed, or when the user shares a new Figma file for the site.
---

# /flux:setup-design

> **Kit paths:** the shared guides are in `${CLAUDE_PLUGIN_ROOT}/guide/` (`COMPONENT-GUIDE.md`,
> `FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`): wherever this command names one, read it
> there. This client's own files are in `docs/build-kit/` (`DESIGN-TOKENS.md`,
> `RULES-ADJUSTMENTS.md`, `pages/`, `ref-videos/`). If `CLAUDE.md` has no
> `## Starter build conventions` section, the project is not set up: tell the user to run
> `/flux:setup-project` first, and stop.

A thin driver over **FIGMA-TOKENS.md**
(steps T1–T8). All the rules live there: this skill only works out *which step comes next* and
runs it. Never skip or shorten a step because this skill was used.

## 0. Arguments

- **`<figma link>` (one or more):**
  - No `docs/build-kit/DESIGN-TOKENS.md` yet: a new setup. Start at T1 with these files.
  - DESIGN-TOKENS.md exists and the link's file key is **not** in its Sources: run FIGMA-TOKENS.md
    → "Adding a Figma file later" for that file, then add its pages to the page map (T8 step 1–7
    for that file only, appended under its own groups).
  - The file key is already in Sources: treat it as no argument (continue).
- **No argument:** continue from where the last run stopped (section 2). If everything is done,
  show a short summary (files, token counts, pages in the map) and suggest `/flux:build-page`.
- **`refresh`:** FIGMA-TOKENS.md → "When the design changes" on the pages the user names (ask
  which, if none named), then T8 "Refresh". Report what changed: new or different values to
  decide, new pages, missing frames. Never change a token or the map without the user agreeing.

If DESIGN-TOKENS.md exists but its Sources belong to another client's Figma file (a file key
that isn't the one the user is setting up, and no `/flux:setup-design <link>` for it), stop and ask:
the previous client's files were probably not cleared. If the user says they are an old client's,
run `/flux:setup-project` with `--new-client` (it moves them to the temp folder); never delete them
another way.

## 1. Figma connector

Load the `figma:figma-use` skill and the Figma tools (one `ToolSearch` call). If they are
refused, tell the user to sign in (`/mcp` → figma) and stop. Call `create_session` once with the
first file key (T1).

## 2. Work out the next step

Read `docs/build-kit/DESIGN-TOKENS.md` (its Checklist) and `docs/build-kit/pages/INDEX.md`, then
pick the **first** that applies:

| State | Run | Stop for the user? |
|---|---|---|
| No DESIGN-TOKENS.md | T1, T2 (Script A on every file); create DESIGN-TOKENS.md from the template with the Sources table; box 1 when the user confirms the files | **Yes:** ask which pages are the real design (skip Cover, Archive, Old, WIP), and whether the site gets smooth scrolling (Lenis), unless already answered. Write the answer under "Project choices" |
| Box 2 not ticked | T3 (Script B on every chosen page), T4 report, T5 H1–H6 proposal; tick box 2 | **Yes:** show the report and the flags; ask for each decision (keep or merge) and to confirm H1–H6 |
| Box 3 or 4 not ticked | T6: write the decisions (box 3), then the CSS (box 4) | No |
| Box 5 not ticked | T7: complete DESIGN-TOKENS.md, tick box 5; the gate is open | No |
| No `pages/INDEX.md` | T8: write the page map and an empty `BLOCKS.md` | **Yes:** show the map; ask the user to check names, addresses, `Skip` and `Ask` rows |
| Everything done | Summary only | — |

Run steps that don't stop for the user straight on in the same run (box 3 → 4 → 5 → page map).
Tell the user in one line which step you are running. When a step stops for the user, end the
run with the question; their answer in the chat continues it.

## 3. Rules that matter most here

- Copy values exactly, never rounded (T6). Reuse an existing `@theme` token before adding one.
- Never decide a flagged value yourself: near-duplicate colours and sizes are the user's call.
- Never delete a page-map row, reset a status, or overwrite a name the user set (T8 "Refresh").
- Figma asset and video URLs are short-lived: don't paste them into files or the chat.

## 4. Hand over

End with what was done, anything waiting on the user (decisions, `Ask` rows in the map), and the
next command: *"Next: `/flux:build-page`"* once the gate is open and the
map is checked.
