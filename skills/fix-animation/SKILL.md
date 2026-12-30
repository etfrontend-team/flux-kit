---
name: fix-animation
description: Build or fix an animation so it moves exactly like the designer's reference video and/or reference website, rebuilt in the project's own animation library whatever library the reference uses (GSAP, Webflow, CSS, Framer, anime.js…). Usage `/flux:fix-animation <page>` (every animation row of the page still To do), `/flux:fix-animation <page> <row or section>` (e.g. `/flux:fix-animation home N12`, `/flux:fix-animation home events`), or `/flux:fix-animation <page> <section> <reference URL or video> [what to change]`. Measures the reference with `pnpm motion:probe`, reads its real values, rebuilds it, measures ours, compares and repeats until it matches, then has the qa-motion-checker agent confirm (a small change to a built animation is left for the next QA to confirm). Use when an animation is missing, looks wrong, or must match a reference.
argument-hint: "<page> [section] [reference link or video] [what to change]"
---

# /flux:fix-animation

> **Kit paths:** the shared guides are in `${CLAUDE_PLUGIN_ROOT}/guide/` (`COMPONENT-GUIDE.md` and its parts
> `GUIDE-*.md`, `PLAN-FILES.md`, `FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`): wherever this command names
> one, read it there. This client's own files are in `docs/build-kit/` (`DESIGN-TOKENS.md`,
> `RULES-ADJUSTMENTS.md`, `pages/`, `ref-videos/`). If `CLAUDE.md` has no
> `## Starter build conventions` section, the project is not set up: tell the user to run
> `/flux:setup` first, and stop.

You are the **manager**: the agent does the work, you talk to the user. It cannot ask them anything. Never
build or fix a movement yourself.

**Live page:** start with `node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open --once` from the project's
root. If it fails, go on without it;
if it prints `STOP`, do what that says instead.

## 1. Find the rows

1. Match the page in `docs/build-kit/pages/INDEX.md` (no match, or two: list the closest and ask) and
   find its plan (`docs/build-kit/pages/<slug>.md`). "Header", "footer" or "menu": the plan is
   `pages/header-footer.md`, and the page is `Header and footer`. A plan is in parts
   (`${CLAUDE_PLUGIN_ROOT}/guide/PLAN-FILES.md`): notes rows are in the overview and in each section's file
   in `pages/<slug>/`. List them all with
   `grep -n '^| *N[0-9]' docs/build-kit/pages/<slug>.md docs/build-kit/pages/<slug>/*.md`, which also says
   which file each row is in. No such folder: the plan is the one file.
2. Take the notes rows with Phase `animation` that are still `To do`, or `Asked` and now
   answered by the user, or the row or section the user
   named (a section with several rows takes them all, `Done` ones too; a small change, section 3, takes
   only the row it changes). Nothing to do: say so and stop.
3. No notes table, or an animation the user asks for that has no row: the animation agent adds it first.
   Pass on the user's words and every reference in full.

**Never ask about a library difference.** Whatever the reference uses (GSAP, Webflow, CSS, Framer…), the
agent rebuilds the motion in this project's own library.

## 2. Get ready

`curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/`. If it does not answer, start `pnpm dev`
in the background, wait for 200, and stop it at the end (only the one you started).

## 3. Start the animation agent

Never while another agent is editing files. Start **one** `flux:animation-agent` and wait for it. More
than 4 rows: one agent for each group of up to 4 rows, one after another, so each stays sharp. The
description is `<Page>: <what moves>` (e.g. `Home: postcard and buttons`). It cannot see this chat, so
write out:

- **Kit folder:** `${CLAUDE_PLUGIN_ROOT}`
- **Page:** name, web address, plan file path
- **Rows:** each row in full with the file it is in, and whether to redo it if it is already `Done`; or "no row yet"
- **Extra:** reference URLs or videos and what the user wants changed, in their words
- **Answers:** what the user decided about rows marked `Asked`
- **Small change:** only for a small change (below): the words "small change", and the one row
- **QA follows:** only when `/flux:build-page` says so (its 2a, and 2b step 4): the words "QA follows: yes".
  Never when this command is run by itself: the agent then starts its own motion checker

**One small change is one job** (user rule, 2026-12-29). A small change is a change to only the colour,
opacity, strength, duration, delay or curve of an animation that is already built ("make this hover
faster"): the trigger, the elements that move and the structure stay the same. Say "small change" in the
input, and add no other test or fix to it. The agent then takes its quick path and starts no motion
checker. Anything else that needs testing goes to the next QA, not into this job. A new animation, and any
other change, goes in as before, without those words.

## 4. Read its report

- `STATUS: question`: ask the user in plain words, then continue the **same** agent (`SendMessage`)
  with the answer. Inside `/flux:build-page`, first finish everything the question does not block.
  A question that only says the local site does not answer is not for the user: start `pnpm dev` again
  (section 2), then continue the same agent.
- `STATUS: done`: do the two checks in `${CLAUDE_PLUGIN_ROOT}/skills/build-page/SKILL.md`, section 3 (the plan check script, and the report's `READ:` line). Then
  check that each row's Status in the plan matches the report, and that every `Asked` row
  says what is asked. A row that needs a new package comes back `Asked`: put it to the user, and pass a
  yes on under **Answers**. If not, continue the
  same agent once and ask it to finish.

## 5. Tell the user

A few plain lines: what moves now, how closely it matches (numbers), any difference the designer asked
for, and anything left for a person. How the motion *feels* is the one thing only a person can judge:
name the page and where to look. After a small change on a part that already has a `QA` line, add one
line: "The agent measured its own change. `/flux:qa <page>: <section>` has it checked by a fresh checker."
Don't start that QA yourself. If its report has `LESSONS-NEW`, add one line: "The agent learned
<n> new lessons. `/flux:lessons` opens them." A line of `~/.claude/flux-kit/LESSONS-INBOX.md` marked ` (broken again ×3)` or more: add "This lesson is not working: <the line>", and suggest moving it into the agent's own steps or a check in the tool.

**The last line of your reply is the next command**, so the user always knows what to type: `Next: <command>` and a few plain words on what it does. One command, the most useful one, written out in full with the page or section name so it can be copied. Only when your reply ends with a question for the user is there no `Next:` line: the question stays last. Here: `Next: /flux:qa <page>: <section>` (a fresh check of the change) when that part passed QA before; else `Next: /flux:build-page <page>` (carries on with the page), or the next page when this one is complete.
