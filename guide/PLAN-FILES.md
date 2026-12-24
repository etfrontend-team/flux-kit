# The plan's files: one overview, and one small file for each section

A page's plan is saved in parts (since kit 1.14.0), so that an agent working on one section reads only
that section. The rules about **what** a plan holds have not changed (`GUIDE-PLAN.md`, P1 to P3). This
page only says **where** each thing is saved. Wherever a guide, an agent or a command says "the plan",
"the plan file", "the notes table", "the responsive table" or "the section's row", look here for the file.

## Two layouts: check which one the page has

| Layout | How to tell | What to do |
|---|---|---|
| **In parts** (every plan made with kit 1.14.0 or later) | The folder `docs/build-kit/pages/<slug>/` exists | Follow this page |
| **One file** (plans made before 1.14.0) | No such folder. Everything is in `docs/build-kit/pages/<slug>.md` | Read and write that one file, exactly as before. Sections planned later for this page go in the same file. Never split a plan by yourself: only when the user asks |

The header and footer follow the same rule: `pages/header-footer.md` alone (one file), or with the folder
`pages/header-footer/` (in parts).

## The overview: `docs/build-kit/pages/<slug>.md`

It holds what the whole page shares, and nothing that only one section needs. Keep it short.

- The title, the `Status:` line and the `QA:` line under it.
- The page's address, Figma file key, frames and widths.
- What the user decided for the whole page, and the questions still open.
- `## Project facts` (Step 0).
- `## Section inventory` (P2), one row for each section, with two more columns at the end:
  `| # | Figma section | Pattern (slug) | Decision | Heading | Desktop | Phone | Other frames | File | Status |`.
  **File** is the section's file (`[01-hero](home/01-hero.md)`). **Status** is here and nowhere else.
- `## Designer notes & behaviour` (P1b): only the rows for the whole page or for several sections
  (loader, smooth scroll, header on scroll, one rule for every section). Same columns as always.
- What several sections share: lists in the admin (collections), assumptions for the whole page.
- `## Real content` (P7), written when the page is finished.

## A section's file: `docs/build-kit/pages/<slug>/<nn>-<short-name>.md`

`<nn>` is the row number with two digits, `<short-name>` a few lower-case words with dashes
(`home/03-rooms.md`). It holds everything the build of that one section needs:

- `# <n>. <Section name>` and, under it, `Page: [<Page>](../<slug>.md)`.
- `## Plan row`: the section's inventory row again, without the File and Status columns (pattern,
  decision, block, heading, every node ID).
- `## Values from Figma` and `## Fields` (the fields of a new block, or of the variant).
- `## Designer notes & behaviour`: this section's rows, with the same columns and the same row IDs as P1b
  says. Row IDs (`N1`, `N2`…) are numbered once for the whole page, so an ID names one row whichever
  file it is in. A row from the overview that touches this section is not copied: one line names it
  (`Rows in the overview that apply here: N7, N12`).
- `## Responsive decisions` (P2b): this section's row.
- Behaviour, accessibility, files, seed, assumptions and risks that are about this section only.
- `## Join`: only for a section built at the same time as another one. What it needs in the shared files
  (the block list, `RenderBlocks.tsx`, the seed script), ready to paste. The build agent writes it, the join
  agent reads it. It stays in the file afterwards as a record.
- `## Record`: dated lines, newest last: a difference that could not be removed (the numbers and why),
  each fix (what was wrong, what changed), each QA.

The header and footer: `pages/header-footer/header.md` and `pages/header-footer/footer.md`, each with the
values, fields, notes rows, responsive rows and record of its half. The `## Parts` table, with each part's
Status, stays in `pages/header-footer.md`, with the project facts and the notes rows for the whole site.

## Where each thing is

| The guide, an agent or a command says | In a plan in parts, that is |
|---|---|
| The plan's `Status:` line, the `QA:` line, `Status: Complete` | The overview |
| The project facts (Step 0) | The overview |
| The inventory; a section's Status (`To do`, `Built (…)`, `Blocked (…): <question>`, `Later`) | The overview's inventory row |
| The header's or footer's parts and their Status | `## Parts` in `pages/header-footer.md` |
| A section's node IDs, values, fields | The section's file |
| A section's notes rows and their Status | The section's file |
| A notes row for the whole page or for several sections | The overview |
| **Every** notes row of the page (the animation rows still `To do`, the rows still `Asked`, the `content` rows for P7) | The overview's table and every section file's table: `grep -n '^| *N[0-9]' docs/build-kit/pages/<slug>.md docs/build-kit/pages/<slug>/*.md` |
| The section's row in the Responsive decisions table (P2b) | The section's file |
| "A line on the section's row": a difference left, a dated fix, a QA note | `## Record` in the section's file |
| The list of real content (P7) | The overview |

One fact, one place: a Status is never written in two files.

## The check

`node <kit folder>/scripts/plan-check.mjs <slug>` (from the project's root; `header-footer` for the header and
footer; no name: every plan) reads the plan's files and prints `OK`, or a `PROBLEM <file>: <what>` line for
each thing to fix: a section's file that is missing or has a part missing, a Status outside the overview, a
notes row ID used twice, a file no inventory row links to. It changes nothing. The plan agent runs it before
it reports, every other agent after it wrote to the plan, and the manager before it accepts a report. A
one-file plan passes as it is.

## Who reads what

| Who | Reads |
|---|---|
| The manager (the main chat) | The overview. A section's file only to check a record an agent reported |
| The plan agent | Writes the overview, then each section's file as soon as that section is planned |
| The build agent, for one section | The overview and that section's file. No other section's file |
| The build agent, joining two sections | `## Join` in each of the two sections' files |
| The build agent, for the header or the footer | `pages/header-footer.md` and its own half's file |
| The build agent, finishing a page | The overview, and the notes tables of every section file (the `grep` above) |
| The animation agent, the motion checker | The overview and the file of each section its rows are in |
| The QA agent | The overview and the file of each section it checks |

A file names a row that is in another file (`row N7 in header-footer.md`): read that row only, with `grep`,
not the whole file.

## The approval (P3) does not change

The user still sees the whole plan at once: the inventory, the fields of each new block, every notes row
and every responsive decision. The plan agent puts them together from these files for its report.
