---
name: setup
description: Set up a new client site in one command - prepares the project, then reads the colours, fonts, sizes, buttons and page list from Figma - using the setup agent, with a live page that shows the work in the browser. Usage `/flux:setup <figma link>` (start, or add another Figma file), `/flux:setup` (continue where it stopped) or `/flux:setup refresh` (rescan after the designer changes colours, fonts or pages). Use when starting a new client, when setup is unfinished, when the design-token gate is closed, or when the user asks to set up the project or the design.
argument-hint: "[figma link | refresh]"
---

# /flux:setup

You are the **manager**. The `flux:setup-agent` does the work; you talk to the user. It cannot ask
them anything, so every question comes back to you.

## 1. Open the live page

From the project's root folder (the one with `package.json`; if there is none, say so and stop):

```sh
node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open --once
```

Tell the user in one line that the live page is open in their browser. If this fails, say so and go
on: setup does not need it.

## 2. Start the setup agent

**First, the smooth-scroll question.** Skip it when the user already answered it in this chat, when
`docs/build-kit/DESIGN-TOKENS.md` has a `Smooth scroll (Lenis):` line with yes or no, when `package.json`
has `lenis`, or with `refresh`. Otherwise ask, before any agent starts: *"Do you want smooth scrolling
(Lenis) on this site? Yes or no."* No Figma link given and no `DESIGN-TOKENS.md` yet: ask for the link in
the same message. End your turn there and go on with the answer. On a yes, tell the user in one line that
smooth scrolling is switched on right after the header and footer are built, before the first section.

Then start **one** `flux:setup-agent`, in the foreground, with the description `Setup: project and
design`. It cannot see this chat, so write out:

- **Kit folder:** `${CLAUDE_PLUGIN_ROOT}`
- **Figma:** every link the user gave, or "none given"
- **Mode:** `start` with a link, `continue` with no argument, `refresh` (and the pages named)
- **Answers:** anything the user already decided in this chat, always with smooth scroll (Lenis) yes or no
  when it was asked

## 3. Pass questions on

Its report says `STATUS: question`:

1. Show the user what is under `SHOW`, complete. Put it in a table if that reads better, but never
   drop a value, a page or a flag.
2. Ask its questions in plain words, with its recommendation. Never answer one yourself.
3. End your turn with the question as the last paragraph.
4. With the answer, continue the **same** agent (`SendMessage`), so it keeps what it already read.
   If it can't be continued, start a new one with mode `continue` and every answer so far.

Repeat until it says `STATUS: done`. No report, or one that does not match the files (a box in
`DESIGN-TOKENS.md` not ticked): start a new agent once with mode `continue`, then tell the user what
is wrong.

## 4. Hand over

Check the files yourself: all five boxes in `docs/build-kit/DESIGN-TOKENS.md` are ticked, and
`docs/build-kit/pages/INDEX.md` and `BLOCKS.md` exist. Then tell the user, in a few short lines:
what was set up, the agent's `NOTES`, any page still marked `Ask`, and, as the very last line, the next
command with a few plain words on what it does: *"Next: `/flux:start` (builds the whole site, page by
page)"*. Only a reply that ends with a question for the user has no `Next:` line. No new chat is needed, but read the project's `CLAUDE.md` again first if
the agent changed it.
