---
name: qa
description: Check a built page by itself, fix every problem it can, and write a plain-language report of what was wrong, what was fixed and what is left for a person. Usage `/flux:qa <page>` (e.g. `/flux:qa home`) or `/flux:qa <page>: <sections>` (e.g. `/flux:qa home: hero, what's on`). Use when the user asks to QA, test, check or review a page or section, or wants a page checked and fixed without checking it themselves. /flux:build-page runs it before marking a page Complete.
argument-hint: "<page> or <page>: <sections>"
---

# /flux:qa

> **Kit paths:** the shared guides are in `${CLAUDE_PLUGIN_ROOT}/guide/` (`COMPONENT-GUIDE.md` and its parts
> `GUIDE-*.md`, `PLAN-FILES.md`, `FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`): wherever this command names
> one, read it there. This client's own files are in `docs/build-kit/` (`DESIGN-TOKENS.md`,
> `RULES-ADJUSTMENTS.md`, `pages/`, `ref-videos/`). If `CLAUDE.md` has no
> `## Starter build conventions` section, the project is not set up: tell the user to run
> `/flux:setup` first, and stop.

You are the **manager**: the agent does the work, you talk to the user. It cannot ask them anything. Never
fix a finding yourself.

**Live page:** start with `node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open --once` from the project's
root. If it fails, go on without it;
if it prints `STOP`, do what that says instead.

## 1. Find the page

Match the argument against `docs/build-kit/pages/INDEX.md` (Page or Web address; case and dashes
ignored). No match, or two: list the closest rows and ask. No argument: the page marked `Built` or
`In progress`; if there are several, ask which. A page with no section `Built`: say so and stop.

## 2. Get ready

`curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/`. If it does not answer, start `pnpm dev`
in the background, wait for 200, and stop it at the end (only the one you started).

## 3. Start the QA agent

Never while another agent is editing files. Start **one** `flux:qa-agent` with the description
`<Page>: full check` (or, for sections, `<Page>: <section> check`, with each section's exact name in the plan;
for the header and footer, `Header and footer: check`)
and wait for it. It cannot see this chat, so write out:

- **Kit folder:** `${CLAUDE_PLUGIN_ROOT}`
- **Page:** name, web address, plan file path
- **Sections:** "all", or the ones named: by the user, or by `/flux:build-page` for the section (or the
  two sections) it has just built
- **Check everything:** yes only if the user said so, else no (what already passed and has not changed
  is skipped)
- **Finish the page:** yes only for the last check of a page from `/flux:build-page` or `/flux:start`
  (Sections: "all"), else no. Never with named sections
- **Answers:** decisions the user made about the last report's "Left for you"

**One QA agent for several sections** (only from `/flux:build-page` and `/flux:build-section`, which check
each section as it is built). Every new QA agent reads the guides and the lessons, so a new one for each
section reads them again each time. Instead:

- The first section's check starts a new agent, as above. Keep its ID, and count its section runs.
- For the next section (or round of two) of the same page, **continue the same agent** with `SendMessage`.
  The message's first line, and its `summary`, are the new description, `<Page>: <section> check`: the live
  page reads them, and would go on showing the last section without them. Then the same list as above:
  the new sections, **Check everything: no**, **Finish the page: no**, and any answers.
- **Start a new agent** after one agent has done 4 section runs (its memory grows with every run, and it
  gets less sharp), and whenever it cannot be continued: it is lost, or this chat was summarised and you no
  longer have its ID or its count.
- **Always a new agent** for the last check of a page (Sections: "all") and for the header and footer.
  Neither is continued afterwards, and neither counts towards the 4.
- Any other message to a QA agent (an answer, "write the missing report") has the description it is
  working under as its `summary`.
- Only the QA agent is used again. Its checkers are new agents every time: it starts them itself.

## 4. Read its report

- `STATUS: question`: ask the user in plain words, then continue the **same** agent (`SendMessage`)
  with the answer.
  A question that only says the local site does not answer is not for the user: start `pnpm dev` again
  (section 2), then continue the same agent.
- `STATUS: done`: check that the report file exists and the plan has its `QA:` line (with named sections
  there is no such line in the overview: check the dated `QA` line in each section's record instead, with
  `grep`; for the header and footer the line is in `header-footer.md`, and the plan check takes
  `header-footer`). `RESULT: not checked` from a header and footer run has no report: `/flux:build-page`
  → "2a" says what to do. If either is
  missing, continue the same agent once and ask it to finish. Then do the two checks in
  `${CLAUDE_PLUGIN_ROOT}/skills/build-page/SKILL.md`, section 3 (the plan check script, and the report's
  `READ:` line), before you accept the report. With **Finish the page: yes** and a ✅ or ⚠, the
  plan and INDEX.md must say `Complete` too.

## 5. Tell the user

Keep it short and simple:

```
QA of <Page>: <✅/⚠/❌ result>
Fixed <n> problems, for example:
- <the 3 most important, one plain line each>
Left for you: <n>
- <each one in one line, with who decides>
Full report: docs/build-kit/pages/qa/<file>
```

A check of sections, or of the header and footer, is short on purpose: it leaves rare cases and things for
the whole site untested and writes them down. When its report has `FOR-HARDENING: <n>` above 0, add one
line: "<n> rarer cases were written down. The last check of the page goes through them." Never give those
lines to a build agent.

Do not paste the whole report into the chat, and never ask the user to check the page themselves.
If its report has `LESSONS-NEW`, add one line: "The QA agent learned <n> new lessons. `/flux:lessons`
opens them." A line of `~/.claude/flux-kit/LESSONS-INBOX.md` marked ` (broken again ×3)` or more: add "This lesson is not working: <the line>", and suggest moving it into the agent's own steps or a check in the tool.

**The last line of your reply is the next command**, so the user always knows what to type: `Next: <command>` and a few plain words on what it does. One command, the most useful one, written out in full with the page or section name so it can be copied. Only when your reply ends with a question for the user is there no `Next:` line: the question stays last. Here: something is left that a command can fix: `Next: /flux:fix-section <section> <what is wrong>`; the page is not finished: `Next: /flux:build-page <page>`; the page is complete: `Next: /flux:build-page <the next page>`.
