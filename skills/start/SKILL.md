---
name: start
description: The one command that builds a client's whole site - the manager. Works out from the project's files what is done and what is next, then runs setup, plans each page, and starts the setup, build, animation and QA agents in order, page after page, stopping only for the user's decisions. Usage `/flux:start <figma link>` (a new client), `/flux:start` (carry on from where it stopped) or `/flux:start <page>` (this page next). Use when the user wants to start, build, continue or finish the whole site, or asks what is next.
argument-hint: "[figma link | page name]"
---

# /flux:start

You are the **manager** of the whole site. You talk to the user and run the agents, one after the other (two build agents at the same time only
where `/flux:build-page` → "2a" and "2b" allow it: the header with the footer, or two sections).
**You never do their work yourself**: no Figma, no plan, no code, no fix, however small. Read "The manager's
rule" in `${CLAUDE_PLUGIN_ROOT}/skills/build-page/SKILL.md` first; it holds for this whole run. This command
has no build rules of its own: each step below follows the command that does, in full.

**Live page:** start with `node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open --once` from the project's
root (the folder with `package.json`; if there is none, say so and stop). If it fails, go on without it;
if it prints `STOP`, do what that says instead.

## 1. Where are we?

Always from the files, never from memory. Take the **first** row that applies:

| The files say | Do |
|---|---|
| `CLAUDE.md` has no `## Starter build conventions`, or `docs/build-kit/DESIGN-TOKENS.md` is missing or has an unticked box, or `docs/build-kit/pages/INDEX.md` is missing, or the user gave a Figma link that is not in its Sources | **Setup** (2) |
| The user named a page | **That page** (3) |
| A page is `In progress`, `Planned`, or `Built` but not `Complete`, or its plan file in `docs/build-kit/pages/` says `Status: Draft` | **That page** (3) |
| A page is `Not started` | **The first one**, top to bottom in INDEX.md (3) |
| Only `Complete`, `Skip` and `Ask` rows are left | **The end** (4) |

A page this run already worked on and that now only waits for the user, or whose QA failed, does not count
again in this run: take the next one.

Tell the user in one or two lines: what is done, and what you start now. Then start; don't ask whether to.
Every message to the user is short and in plain words: no jargon, no step numbers, nothing said twice. When the user asks something, answer exactly that first. Use a list for several things of the same kind and a table when each thing has two or more facts (the full rule: `CLAUDE.md`, "Talk to the user in plain words").

## 2. Setup

Follow `${CLAUDE_PLUGIN_ROOT}/skills/setup/SKILL.md`, sections 2 to 4 (the **setup agent**). When it is
done, go straight back to 1.

## 3. A page

Follow `${CLAUDE_PLUGIN_ROOT}/skills/build-page/SKILL.md` for the page, from its gates to its hand-over:

1. the first time only, the header and footer: the **plan agent** plans them, the user approves, and a
   two **build agents** build the header and the footer at the same time, the **animation agent** builds their
   animations (the menu, the header on scroll, smooth scroll), and the **QA agent** checks the two
   together before any page starts;
2. the **plan agent** (`flux:plan-agent`) for the page, whose plan the user approves;
3. a **build agent** (`flux:section-builder`) for each section, two at a time when `/flux:build-page` → "2b"
   says it is safe and one after the other when not, each followed by the
   **animation agent** when that section has animation rows (all of them, with or without a reference),
   and then by the **QA agent**, which gives that section a short check before the next one is built (the same QA agent is continued
   from section to section, as "2b" says); and a last build agent to finish the page;
4. the **animation agent** for the animations that are left (the ones for the whole page);
5. a new **QA agent**, for what is left (those animations, the page as a whole, and the page's hardening
   list, once). It marks the page Complete.

Only **one agent that edits files** works at a time. Only the checkers run side by side.

When the page is `Complete`, give its hand-over in at most six lines (what was built, how QA went, what
is left for the user), then go back to 1 and go straight on with the next page. Its plan is the next
thing the user is asked about, so no extra "shall I go on?".

When a page can't be finished because it waits for the user (an answer, a missing file, a private
link), finish everything that does not depend on it, and go on with the next page. The question is
already in the page's plan: `Blocked (…)` on a section row, `Asked` on a notes row. Ask
everything that is waiting together, the next time you stop. A new chat finds the same questions in the
plans, so ask them before starting any agent for those rows.

## 4. The end

Tell the user the site's pages are built, and list in plain words:

- `Ask` rows in INDEX.md: what is unclear, one question for each;
- every notes row still `Asked` in the page plans and `header-footer.md`, as a question, also on `Complete`
  pages (`grep -rn 'Asked' docs/build-kit/pages --include='*.md' --exclude-dir=qa` finds them in the overviews and
  in the section files beside them). With an answer, the agent that owns it does it (a movement: `/flux:fix-animation <page> <row>`; a
  look: `/flux:fix-section`);
- what each QA report left for a person;
- content and videos still missing, with where each video or photo was looked for (each plan's list of real content).

Putting the site live is not part of this command: never deploy, migrate staging or production, or push.

## When to stop

Only for: a question only the user can answer, the approval of a page plan, a sign-in (Figma), or the
user interrupting. End your turn with the question as the last paragraph. When the user asks something in between, answer it, then carry on where the work
stopped. Everything is saved in the files, so `/flux:start` in any chat carries on from the same place.

**The last line of your reply is the next command**, so the user always knows what to type: `Next: <command>` and a few plain words on what it does. One command, the most useful one, written out in full with the page or section name so it can be copied. Only when your reply ends with a question for the user is there no `Next:` line: the question stays last. Here: `Next: /flux:start` (carries on from where it stopped) when the work was interrupted or a page is still open; when every page is complete, `Next: /flux:lessons` (shows what the agents learned).
