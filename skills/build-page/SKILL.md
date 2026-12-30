---
name: build-page
description: Build a whole page of the client site from Figma, start to finish in one run (header and footer first if they are not built yet), with no Figma link or instructions needed — it looks the page up in docs/build-kit/pages/INDEX.md and resumes from the page's plan file. Usage `/flux:build-page <page>` (e.g. `/flux:build-page stay`), `/flux:build-page` (show the map and suggest the next page) or `/flux:build-page refresh-map` (rescan Figma for new or changed pages). Use when the user asks to build, continue or finish a page from the Figma design.
argument-hint: "[page name | refresh-map]"
---

# /flux:build-page

> **Kit paths:** the shared guides are in `${CLAUDE_PLUGIN_ROOT}/guide/` (`COMPONENT-GUIDE.md` and its parts
> `GUIDE-*.md`, `PLAN-FILES.md`, `FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`): wherever this command names
> one, read it there. This client's own files are in `docs/build-kit/` (`DESIGN-TOKENS.md`,
> `RULES-ADJUSTMENTS.md`, `pages/`, `ref-videos/`). If `CLAUDE.md` has no
> `## Starter build conventions` section, the project is not set up: tell the user to run
> `/flux:setup` first, and stop.

You are the **manager**. This command works out *what is next* and *which agent does it*. All the build
rules live in COMPONENT-GUIDE.md and its parts (`GUIDE-*.md`, one for each job), and the agents follow them.
You read none of those parts yourself.

## The manager's rule

**You talk to the user and run the agents. You never do their work**, however small it is.

| You do | An agent does |
|---|---|
| Talk to the user: progress, questions, plan approval | Everything in Figma |
| Read the kit's files and the plan files to see where things stand | The plan, the notes and the records in `docs/build-kit/` |
| Start the agents one after the other, and continue them with the user's answers | Every change to the site: code, CSS, content, database, packages |
| Start and stop the local site | Every check: screenshots, lint, migrations, QA |
| Check that a report matches the files | Every fix, also a one-line one |

- An agent failed or left something out: continue it, or start a new one with what is missing. It failed
  twice: tell the user what is wrong. Never finish the work yourself.
- The user asks for a change while you work: give it to the agent that owns it (a look to the build agent
  with job `fix`, a movement to the animation agent, the plan to the plan agent). A small change to a built
  animation (only its colour, opacity, strength, duration, delay or curve) is one job of its own: say "small
  change" in the animation agent's input and add no other test or fix to it (user rule, 2026-12-29;
  `${CLAUDE_PLUGIN_ROOT}/skills/fix-animation/SKILL.md`, section 3). Anything else that needs testing goes
  to the next QA.
- An agent cannot see this chat and cannot ask the user anything. Write its input out in full, and bring
  its questions here. Show what is under its `SHOW` complete, with its recommendation. Never answer for
  the user.
- Wait for each agent to finish. Continue one with `SendMessage`, so it keeps what it already read; if that
  is not possible, start a new one with every answer so far.
- **The local site is yours.** Before **every** agent you start (not only the first), check that
  `http://localhost:3000/` answers; if it does not, start `pnpm dev` again and wait for 200. An agent that
  reports the site does not answer has no question for the user: start the site, then continue that
  agent, or start a new one for the same job. That does not count as a failure.

**Live page:** start with `node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open --once` from the project's
root. It shows the user who is doing what. Give every agent you start the description
`<Page>: <what>` (a section by its exact name in the plan's Figma section column, up to any `:`, `(` or `,`, e.g. `Home: What's On`), because the page shows those words and highlights that section. If it fails, go on without it;
if it prints `STOP`, do what that says instead.

## 0. Arguments

- **No argument:** read `docs/build-kit/pages/INDEX.md`, show a short summary (pages per
  status) and suggest the next page: the one `In progress`, else the first `Not started` in the
  Primary group. Stop there.
- **`refresh-map`:** start the **`flux:setup-agent`** the way `${CLAUDE_PLUGIN_ROOT}/skills/setup/SKILL.md`,
  sections 2 and 3, describes, with mode `refresh` and "only the page map (T8)". Report what changed, stop.
- **`<page>`:** match it against INDEX.md's Page or Web address columns (case and dashes
  ignored: `food and drink`, `food-and-drink`, `/food-and-drink` are the same). If two rows match,
  or none, list the closest rows and ask. Rows with status `Skip` or `Ask`: say why and ask
  before going on.

## 1. Gates (stop and report if one is closed)

1. **Tokens:** FIGMA-TOKENS.md → "The gate". INDEX.md's file key must be in DESIGN-TOKENS.md's
   Sources. If closed, don't set up the design here: say what is missing and tell the user to run
   `/flux:setup <figma link>` (or `/flux:setup` to continue a setup that stopped).
2. **Page map:** if `docs/build-kit/pages/INDEX.md` is missing, tell the user to run
   `/flux:setup`, which writes it, and stop.

Figma itself is opened by the agents. One reports that Figma is refused: tell the user to sign in (`/mcp`,
then figma), then continue it.

## 2. Build the whole page in one run

**`/flux:build-page <page>` means the whole page.** One run carries the page through **every** stage
below that is not done yet, in this order, and goes straight on to the next stage when one
finishes. Never stop after one section, one stage or a "good point to pause": the work is done
when the page is `Complete` or a stop below applies.

Read the row's plan file (`docs/build-kit/pages/<slug>.md`, if any) and
`docs/build-kit/pages/header-footer.md`, skip the stages already done, and start at the first
that is not. **A plan is in parts** (`${CLAUDE_PLUGIN_ROOT}/guide/PLAN-FILES.md`): these two files are the
overviews, with every Status, and they are all you read to see where things stand. Each section has a small
file of its own in `pages/<slug>/`, which its agent reads. A plan made before kit 1.14.0 has no such folder:
everything is in the one file, and it works as before. A section row that says `Blocked (…)` already has its question written on it: never start a
build agent for it without the answer. Go on with the rows it does not block, and ask its question the
next time you stop (at once, when nothing else can go on):

| # | Stage | Who does it | Done when |
|---|---|---|---|
| 1 | **Header and footer** (always first: no section is built before them): their plan, then the header and the footer at the same time, then **all their animations** (the menu, the header on scroll, and smooth scroll (Lenis) when the user said yes to it), then one short QA of the two together | **`flux:plan-agent`**, then two **`flux:section-builder`** agents as a round with a `join` between (2a), then **`flux:animation-agent`** for their animation rows, then **`flux:qa-agent`** once (2a) | header-footer.md is `Built`, none of its animation rows is still `To do`, and it has its `QA:` line |
| 2 | **Plan:** Step 0, P1 to P3, your question to the user for the approval, then P4. Rows still `Later` are planned too, unless the user limited the scope | **`flux:plan-agent`** (2a) | The plan is no longer a `Draft` and every row has an approved decision |
| 3 | **Sections:** every row with status `To do`, top to bottom, and every `Blocked` row once the user has answered its question. Two sections at a time when 2b says it is safe, else one by one. A section (or a round of two) is finished before the next one starts: built, then **all** its animations (with or without a reference), then its short QA | **`flux:section-builder`**, a new one for each row, then **`flux:animation-agent`** for that section when it has animation rows, then **`flux:qa-agent`** for that section (2b) | Every row `Built`, moving and checked |
| 4 | **Finish the page:** migration check, list of real content, whole-page check (P6 to P8) | **`flux:section-builder`**, job `finish` (2b) | The list of real content is in the plan |
| 5 | **Animation & behaviour, what is left:** the rows for the whole page, which are in the plan's overview (loader, a fade for every section), and any row of a section or of header-footer.md that is still `To do` (stages 1 and 3 built the others) | **`flux:animation-agent`** (2c) | Every such row `Done`, `Asked` or `Won't do` |
| 6 | **Last QA of the page:** the sections were already checked one by one in stage 3, so this checks only what is left: the animations of stage 5, any section that changed or did not pass, the page as a whole, and the page's hardening list, once (what the section checks wrote down and did not test). The header and footer were checked in stage 1: it checks them again only when their code changed, the user asks, or they have no `QA:` line yet. It fixes and reports by itself, and marks the page Complete. The user does not check | **`flux:qa-agent`** (2c) | QA result ✅ or ⚠ (nothing broken left), plan and INDEX.md say `Complete` |

**The only reasons to stop before the page is Complete:**

- **A gate in step 1 is closed** (tokens, page map), or Figma needs a sign-in: report it and stop.
- **Plan approval** (the header and footer, then the page): show the plan and wait. Once approved, carry on
  in the same run, without being asked again.
- **A question only the user can answer that blocks the next step** (a conflicting reference, a
  private link that the signed-in Chrome could not download). A report with `PRIVATE-LINKS` is not
  a question: download those through the signed-in Chrome at once (`GUIDE-PLAN.md` → P1b, step
  2b) and continue the agent. A question about a missing video or photo that does not say where it
  was looked for is not ready either: continue the agent to do that search first (`GUIDE-PLAN.md` →
  P1b → "Look before you ask"); never do it yourself. Ask it, and first finish everything it does not block: an open question
  about one section's animation never stops the other sections being built.
- **The user interrupts.** When they ask a question, answer it, then carry on from where the
  work stopped unless they said to stop. Never end the answer with "shall I carry on?"

Long work is not a reason to stop. Chats are summarised automatically and the plan file holds
every decision (COMPONENT-GUIDE §0 rule 5), so the run keeps going.

At the start, tell the user in one line which stage the run starts at and why. Every message to the user
is short and in plain words: what is done, what you need from them, what happens next. No jargon, no step
numbers, nothing said twice. When the user asks something, answer exactly that first. Use a list for several things of the same kind and a table when each thing has two or more facts (the full rule: `CLAUDE.md`, "Talk to the user in plain words").

## 2a. The plan, and the header and footer

**The plan agent.** Start **one** `flux:plan-agent` with the description `<Page>: page plan`, or
`Header and footer: plan`. Give it:

- **Kit folder:** `${CLAUDE_PLUGIN_ROOT}`
- **Job:** `header and footer`, `page`, or `sections` (which ones)
- **Page:** name, web address, plan file path, desktop and phone frames (INDEX.md)
- **Scope:** what the user limited or asked for, in their words
- **Answers:** what the user already decided

Its report says:

- `STATUS: question`: show the user the plan (what is under `SHOW`, complete) and ask for the approval
  together with its questions. End your turn with the question. Then continue the **same** agent with the
  answer, so it saves the plan and adds the shared styles.
- `STATUS: done`: check that the plan file is no longer a `Draft`. Keep its Figma session ID for the build
  agents.

**The header and footer** (stage 1): after the plan is approved, build the two **at the same time** (user
rule, 2026-12-28), as a round of two (2b → "A round of two"), when both halves still have rows to build and
the plan is in parts (the folder `pages/header-footer/` exists):

1. Start both in ONE message: job `header` with the description `Header and footer: Header`, and job
   `footer` with `Header and footer: Footer`. Each gets **Round: together with the `<other half>`**. Each
   builds its own global, component and pictures, writes what the shared files need under `## Join` in its
   half's file, and reports `STATUS: ready to join`.
2. One build agent with job `join` and the description `Header and footer: join`, with the two halves'
   files. It registers both globals, puts both in the front-end layout, adds both blocks of rules to
   `layout.css`, makes one migration and runs the seed.
3. Continue the same two agents, both in ONE message, to check their half against Figma. You write the
   Status of the rows and of `header-footer.md` from their reports, as in any round.

One by one instead (job `header` alone, then a new agent with job `footer`), as before, when only one half is
left to build, the plan is one file, or the user said "one by one". A half whose rows are all `Built` is
skipped.

**Their animations, right away** (user rule, 2026-12-28). The menu, the header on scroll and smooth scroll
never wait for stage 5: the user opens the menu from the first minute, and said yes or no to Lenis during
setup. When the header **and** the footer are both `Built`, list their animation rows:
`grep -n '^| *N[0-9]' docs/build-kit/pages/header-footer.md docs/build-kit/pages/header-footer/*.md | grep -i animation`.
Every row with Phase `animation` that is still `To do`, with or without a reference: give them to the
animation agent now, before their QA and before any section. Follow
`${CLAUDE_PLUGIN_ROOT}/skills/fix-animation/SKILL.md`, sections 2 to 4, with the page `Header and footer`,
the plan file `docs/build-kit/pages/header-footer.md` and the description `Header and footer: menu and
scroll motion` (more than 4 rows: groups of up to 4, as that file says).

**One motion check, in their QA** (user rule, 2026-12-29). Write **QA follows: yes** in the input of every
animation agent of this stage when their QA (below) will run right after. The agent then measures and
compares as always, but starts no motion checker of its own: the QA starts the checker for all the rows, at
the same time as its design and code checkers. Each row gets the same fresh check; it only stops being
three checkers one after another, each with an agent waiting for it (25 of the 57 minutes the animations of
one header and footer took). Leave the words out when no QA follows: the user said "skip QA" or "check at
the end", or `header-footer.md` already has a `QA:` line. The agent then starts its own checker, as before.

The page plan may be made at the
same time: the plan agent only reads Figma and writes the page's own plan files.

About smooth scroll in that list:

- No smooth-scroll row: the answer was no, or it is already switched on. Go on.
- `DESIGN-TOKENS.md` → "Project choices" says yes, there is no row, and `grep -rln "SmoothScroll" src`
  finds no layout file: the row was missed. Tell the animation agent "no row yet: smooth
  scroll (Lenis), for the whole site", and it adds the row first.

For all these rows:

- This check runs at the start of **every** run, not only when the header and footer were just built: a site
  whose header and footer were built before this rule gets their animations before the next section.
- The agent reports a question: check that the row says `Asked`, and go on. It never stops the page.
- When it is done, tell the user in one line what moves now (the menu, the header, smooth scrolling).

**Their QA, right away** (user rule, 2026-12-24). When the header **and** the footer are both `Built`, and
`header-footer.md` has no `QA:` line, start **one** `flux:qa-agent` for the two together, after their
animations and before any section starts. The page's plan agent may work while it does: until the QA has
finished, tell the plan agent to write only the page's own plan files (its shared styles, P4, come after
the approval, when no other agent is editing). Follow `${CLAUDE_PLUGIN_ROOT}/skills/qa/SKILL.md`, sections 3 and 4, with
**Page:** `Header and footer` and the plan file `docs/build-kit/pages/header-footer.md`, **Sections:** all,
**Check everything: no**, **Finish the page: no**, and the description `Header and footer: check`. It is a
new agent of its own: never the one that is continued for the sections (2b step 5), and it does not count
towards that agent's 4 runs.

- Their animations were built just before it. A row that says `motion checker passed` is not checked again;
  a row that says `motion checker: not run, for the QA` is checked in this run (with "QA follows", that is
  every row with a reference: say so in the QA agent's input);
  smooth scroll needs no motion checker. A row that is `Asked` waits for the user and is not checked.
- ✅ or ⚠: one line to the user, keep its `LEFT-FOR-YOU` and report path for the hand-over, and go on.
  Stage 6 then skips the header and footer, unless their code changes after this or the user asks.
- ❌: go on with the page. `header-footer.md` has the `QA:` line with ❌, so stage 6 checks them again.
- `RESULT: not checked` (no address of the site shows them yet): nothing is wrong and there is no report.
  Tell the user in one line and go on. `header-footer.md` has no `QA:` line, so stage 6 of the first page
  checks them.
- The user said "skip QA" or "check at the end": leave this out. Stage 6 of the first page checks them, as
  it did before.

## 2b. Build agents: together when safe, one by one when not

Every job goes to a new **`flux:section-builder`**, which starts with a clean memory, does that one job,
records it and reports back. This keeps the last section as sharp as the first, however long the page.
`/flux:build-section` and `/flux:fix-section` use the same rules.

**Before the first one**, the site must be running: `curl -s -o /dev/null -w '%{http_code}'
http://localhost:3000/`. If it does not answer, start `pnpm dev` in the background and wait for 200. Stop it
at the end of the run (only the one you started).

**Before each round, decide by yourself. Never ask the user which way to run.**

Take the next rows with status `To do`, top to bottom. Two rows may run together only when
ALL of these are true:

1. Each has a different block (BLOCKS.md). A `Reuse`, `Variant` or `Custom class` row never
   runs beside the row that builds or changes the same block.
2. Neither is `Blocked`, and neither waits on an answer from the user.
3. Both jobs are `section`. The jobs `fix` and `finish` always run alone. `header` and `footer` run
   together only with each other, as 2a says, never beside a section.
4. The site already has its section base (`src/blocks/pageBlocks.ts` and
   `src/components/blocks/RenderBlocks.tsx` exist: the site's first section always runs alone), and
   the plan is in parts (the folder `pages/<slug>/` exists: a one-file plan runs one by one).

All true: start both build agents in ONE message, so they run at the same time (at most 2).
Any one false, or only one row left: start one agent and wait for it, as before.

**The rule behind it:** agents run together only while each one writes in its own section's
files. Only ONE agent at a time writes the shared files: `pageBlocks.ts`, `RenderBlocks.tsx`,
the seed script, the migrations, `payload-types.ts`, the shared stylesheets (`@theme` and the
shared CSS files), the plan's overview, INDEX.md, BLOCKS.md, RULES-ADJUSTMENTS.md and the
lessons of this computer (`~/.claude/flux-kit/LESSONS-INBOX.md`). In a round, you are the one who writes
the lessons: the agents report them and you add them.

**A round of two:**

1. **Build apart:** give both agents the input in step 2 below, plus **Round: together with
   `<the other section>`**. Each builds its own block, component and CSS, and writes what it
   needs in the shared files under `## Join` in its section's file. It touches no shared file,
   and reports `STATUS: ready to join`.
2. **Join once:** when both have reported, start one build agent with job `join` and the
   description `<Page>: join <section> + <section>`. Give it the guide folder, the page, and the
   path of each section's file that is `ready to join`. It adds both blocks to the shared files,
   makes one migration for the round, and runs the seed. It reports `STATUS: joined`. A section
   that reported `BLOCKED` is left out (only one section left to join: the join still runs, for
   that one).
3. **Check apart:** continue the same two agents, both in ONE message, and tell them the join is
   done. Your message to each one also holds, under a line `Lessons from this round`, the whole text
   of every lesson the OTHER agent or the join agent reported in this round (none: leave the line
   out). Each proves its own section against Figma at every width and fixes only its own files. A
   screenshot broken by a file that is not theirs: they wait 20 seconds and try again, up to 3
   times, and never fix that file.
   - One reports `STATUS: join again` (it needs one more change in a shared file, such as a field
     it missed): wait for the other agent's report first, then start a `join` agent for that
     section's file alone, then continue the agent that asked, again with `Lessons from this round`
     (every lesson reported in the round since its last message that is not its own).
4. **Records:** each agent writes its own section's file. You write the Status in the overview,
   INDEX.md and BLOCKS.md (as its header says), from each report: `Built (<date>)`, or
   `Blocked (<date>): <the question>`. A report names a rule adjustment: you add its `RA-n` entry
   to `docs/build-kit/RULES-ADJUSTMENTS.md`, with the text the report gives.
   - **Lessons:** a report's `LESSONS-NEW` line holds a lesson: put it in
     `~/.claude/flux-kit/LESSONS-INBOX.md` as soon as you read that report, before you start or
     continue any agent, as `${CLAUDE_PLUGIN_ROOT}/lessons/README.md` → "Writing a lesson" says: read
     the file first; a line that already covers it, no new line; a line that is close, reword it;
     else one new line under `## Build`. A report says `broken again: <the line>`: add
     ` (broken again ×1)` at the end of that line, or raise its number. Make the folder and the file if they are not there. Agents
     working alone write their own, as before.

The user said "one by one" for this run: follow that, and run every job alone.

**For each job** (alone, or one of a round), never in the background:

1. Alone: start **one** and wait for it. A round: as above. Never more than two at once, and never
   two that are not a round.
2. Give it:
   - **Job:** `section`, `header`, `footer`, `fix` or `finish`
   - **Guide folder:** `${CLAUDE_PLUGIN_ROOT}/guide`
   - **Page:** name, web address, plan file path
   - **Figma:** file key, Figma widths (INDEX.md "Widths:"), and the session ID if the plan agent gave one
   - **This section:** the path of its own file (the inventory's File column, e.g.
     `docs/build-kit/pages/home/03-rooms.md`); the agent reads its plan row, P2b decisions and
     designer-notes rows there, so don't copy them. For the header or footer: its rows of `## Parts`, and
     the path of its half's file (`pages/header-footer/header.md` or `footer.md`). **A one-file plan** (no
     folder `pages/<slug>/`): its plan row in full (pattern class, decision, block, desktop and phone node
     IDs, P2b decisions) and its designer-notes rows in full, as before
   - **Shared files** it will touch, and the blocks already built on this page
   - **Answers:** what the user decided about an earlier question
3. Read its report:
   - `STATUS: built`: check that the plan row in the overview (and INDEX.md) says so (in a round you write
     them yourself, see "Records" above), and that each of its
     LEFT-DIFFERENCES is in the section's record too (`## Record` in its file; a one-file plan: on that row). Tell the user in one line: "Events built (1440 ✓, 393 ✓)". Keep its
     LEFT-DIFFERENCES, REAL-CONTENT and RULE-ADJUSTMENTS for the hand-over.
   - `STATUS: blocked`: check that the plan row says `Blocked (<date>): <the question>` (the question must
     be in the file, not only in this chat; in a round you write it), and go on with the next rows that don't depend on it.
     When no other row can go on, ask all the open questions together. With the answer, start a
     **new** build agent for that row and add the answer to its input. A report that only says the site
     does not answer is not this case: see "The local site is yours".
   - No report, or the report doesn't match the files (the row is not `Built`): start a new one
     for that row once more, then treat it as blocked.

4. **Its animations, right away** (job `section` only). After `STATUS: built`, look at this section's notes
   rows with Phase `animation` that are `To do` (`grep -n "animation" <the section's file>`; a one-file
   plan: its rows in the notes table). **All of them** go to the animation agent now, before the next
   section, with or without a reference video or website (user rule, 2026-12-28: a section the user can
   see must already move; a row with no reference takes Figma's own motion, as GUIDE-ANIMATION A2 says):
   follow `${CLAUDE_PLUGIN_ROOT}/skills/fix-animation/SKILL.md`, sections 3 and 4, for these rows only, with the
   description `<Page>: <section> motion`. The build agent has finished, so still only one agent edits
   files. After a round of two: once both sections are `Built`, one animation agent for the first
   section, then one for the second. Animation agents never run two at once.
   - Write **QA follows: yes** in the animation agent's input when step 5 will run for this section (not
     when the user said "skip QA" or "check at the end"). It then starts no motion checker of its own,
     and the section's QA starts it beside its other checkers (2a → "One motion check, in their QA").
   - Only the rows for the whole page wait for stage 5: they are in the plan's overview, not in a
     section's file (a loader, a fade that every section gets). The header and footer's rows were built
     in stage 1 (2a).
   - The animation agent reports a question: check that its row says `Asked` with the question, and go on
     with the next section. It never stops the page.
   - The section stays `Built` whatever the animation agent reports: its look was proved in Step 8b.

5. **Its QA, right away** (job `section` only; user rule, 2026-12-24). When the section is `Built` and step 4
   is finished for it, a fresh QA agent checks that section before the next one is built, so a mistake is
   found and fixed while it is one section old and its lesson reaches the next build agent. Follow
   `${CLAUDE_PLUGIN_ROOT}/skills/qa/SKILL.md`, sections 3 and 4, with **Sections:** this section (its exact
   name in the plan), **Check everything: no**, **Finish the page: no** and the description
   `<Page>: <section> check`. The build and animation agents have finished, so still only one agent edits
   files. After a round of two: **one** QA run for both sections, after the animations of both, with the
   description `<Page>: <section> + <section> check`. Never start the next section or round while it works.
   - **It is a short check** (user rule, 2026-12-28): the section's look against Figma and the code rules
     in its own files, about 5 to 10 minutes for one section. What is for the whole site (redirects, cache,
     preview, the admin) or is a case the design does not show goes on the page's hardening list in its
     report, untested, and stage 6 does that list once. Its report's `FOR-HARDENING` count is not work for
     you: never give those lines to a build agent, and never add them to a later section's job.
   - **One QA agent, continued.** A new QA agent reads the guides and the lessons before it checks, so a new
     one for each section reads them again each time. The page's first section starts a new
     `flux:qa-agent`. For each next section or round, continue the **same** agent with `SendMessage`, as
     `/flux:qa` section 3 → "One QA agent for several sections" says: the first line and the `summary` are
     the new description, then the new section names, any answers from the user, and "Finish the page: no".
     Start a new one after it has done **4** section runs (a round of two is one run): its memory grows
     with every run and it gets less sharp. Start a new one too when it cannot be continued (it is lost, or
     this chat was summarised). The checkers are never continued: the QA agent starts new ones every run.
   - ✅ or ⚠: tell the user in one line ("Events checked: 3 problems fixed, nothing left"), keep its
     `LEFT-FOR-YOU` and report path for the hand-over, and go on.
   - ❌: the section stays `Built` and the page goes on. What is still broken is in its report and in the
     section's record; stage 6 checks that section again. Say so in the hand-over.
   - A question (it could not check at all): as `/flux:qa` section 4 says. It never stops the other sections.
   - A section the user asked to build without QA ("skip QA", "check at the end"): leave this step out for
     the run; stage 6 then checks every section, as before.
   - The header and footer have one QA of their own, for the two together, once both are built (2a). Job
     `finish` has none: stage 6 checks its work.

The last job of a page is `finish`, with the description `<Page>: finish the page`.

## 2c. Animation and QA

**One agent that edits files at a time** (the only exception is a round of two build agents: the header with the footer in 2a, two sections in 2b), in this
order: build agents, then animation, then QA.

- **Stage 5:** follow `${CLAUDE_PLUGIN_ROOT}/skills/fix-animation/SKILL.md`, sections 1 to 4, for every
  row still `To do`: the rows in the overview (for the whole page), and any row in a section's file or in
  header-footer.md that 2a and 2b step 4 did not finish. Nothing left: skip this stage. Rows in
  header-footer.md go to an agent of their own, with the page `Header and footer` and that plan file.
- **Stage 6:** follow `${CLAUDE_PLUGIN_ROOT}/skills/qa/SKILL.md`, sections 3 and 4, with **Sections: all** and **Finish the page:
  yes**. Always a **new** QA agent, never the one continued for the sections. It runs for every page, also when every section passed its own QA in stage 3: only this run checks
  the page as a whole, does the page's hardening list once, writes the page's `QA:` line and marks the page
  Complete. It skips the sections that passed and have not changed.

Keep both reports for the hand-over, with the reports of the sections' own QA (2b step 5) and of the header and footer's (2a).

## 3. Check the records (as each agent finishes)

The agents write them; you only check that they match the report. Something is missing: continue that agent
and ask it to write it.

**Two checks on every report, before you accept it** (plan, build, animation and QA agents):

1. **The plan's files:** run `node "${CLAUDE_PLUGIN_ROOT}/scripts/plan-check.mjs" <slug>` from the project's
   root (`header-footer` for the header and footer). It reads only and takes a second. `OK`: go on. A
   `PROBLEM` line (a section file with a part missing, a Status written outside the overview, a notes row ID
   used twice): continue the **same** agent with those lines and ask it to fix them; never fix them yourself.
   Never start the next agent on a plan that does not pass.
2. **What it read:** the report's `READ:` line must name the guide files of its job. A file is missing:
   continue the same agent, ask it to read that file and to check its work against it.

   | Agent | `READ:` must name |
   |---|---|
   | Plan agent | `COMPONENT-GUIDE.md`, `GUIDE-PLAN.md`, `PLAN-FILES.md`, `GUIDE-BUILD.md` (Step 1, Step 2) |
   | Build agent | `COMPONENT-GUIDE.md`, `GUIDE-BUILD.md`; job `finish`: `GUIDE-FINISH-QA.md` too; job `fix`: `GUIDE-BY-HAND.md` too |
   | Animation agent | `GUIDE-ANIMATION.md`, `GUIDE-PLAN.md` (P1b), `GUIDE-BUILD.md` |
   | QA agent | `COMPONENT-GUIDE.md`, `GUIDE-BUILD.md`; the check of a whole page (Sections: all, not the header and footer): `GUIDE-FINISH-QA.md` too. A check of named sections, or of the header and footer, does not read it: never ask for it. A continued QA agent names what it read in its first run |

- The plan: the row's Status in the overview, the notes rows in the section's file. Every open question is
  on its row (`Blocked (…)` on a section, `Asked` on a notes row), and every difference an agent could not
  remove is in the section's record. Check with `grep` on the one file the agent named; don't read the
  other sections' files.
- `docs/build-kit/pages/INDEX.md`: the page's Plan link and Status (`Planned`,
  `In progress (n of m built)`, `Built`, `Complete`).
- `docs/build-kit/pages/BLOCKS.md`: as its header says (new `Planned` blocks after approval,
  **Used on** entries, `Built` after Step 8b).

## 4. Hand over

End with what was done, the `/flux:qa` summary (what the sections' checks and the last check fixed, added up; what is left; the path of the page's report, which lists the sections' reports), anything waiting on the user (approvals, private links, missing content
videos and photos with where each was looked for, conflicts, every notes row marked `Asked`), one line when the agents' reports had `LESSONS-NEW` (*"The
agents learned n new lessons. `/flux:lessons` opens them."*; when a heading of
`~/.claude/flux-kit/LESSONS-INBOX.md` has 15 or more lines, say instead that the list is getting long, that
every agent reads all of it before it starts, and that `/flux:learn` keeps it short), one line for each
line of that file marked ` (broken again ×3)` or more (*"This lesson is not working: <the line>"*, with the
suggestion to move it into the agent's own steps or a check in the tool; `grep -E 'broken again ×([3-9]|[1-9][0-9])' ~/.claude/flux-kit/LESSONS-INBOX.md` lists them; never make that move yourself), and, as the very last line, the next command with a few plain words on what it does, e.g. *"Next: `/flux:build-page stay` (builds the Stay page)"*; when every page is complete, *"Next: `/flux:lessons` (shows what the agents learned)"*. Only a reply that ends with a question for the user has no `Next:` line. Never tell the user to start a new chat; the
next run resumes from the files, in this chat or any other.
