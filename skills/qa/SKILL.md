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
`<Page>: full check` (or `<Page>: <sections>`) and wait for it. It cannot see this chat, so write out:

- **Kit folder:** `${CLAUDE_PLUGIN_ROOT}`
- **Page:** name, web address, plan file path
- **Sections:** "all", or the ones the user named
- **Check everything:** yes only if the user said so, else no (what already passed and has not changed
  is skipped)
- **Finish the page:** yes only from `/flux:build-page` or `/flux:start`, else no
- **Answers:** decisions the user made about the last report's "Left for you"

## 4. Read its report

- `STATUS: question`: ask the user in plain words, then continue the **same** agent (`SendMessage`)
  with the answer.
  A question that only says the local site does not answer is not for the user: start `pnpm dev` again
  (section 2), then continue the same agent.
- `STATUS: done`: check that the report file exists and the plan has its `QA:` line. If either is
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

Do not paste the whole report into the chat, and never ask the user to check the page themselves.
If its report has `LESSONS-NEW`, add one line: "The QA agent wrote down <n> draft lessons. `/flux:learn`
shows them to you."
