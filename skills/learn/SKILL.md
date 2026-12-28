---
name: learn
description: Review the draft lessons the agents wrote down while building, fixing and checking, and send the ones the user approves to the Flux kit, so the same mistake is not made again in any chat, on any teammate's computer or in any project. Usage `/flux:learn` (review the drafts) or `/flux:learn <a lesson in your own words>` (add one yourself, then review). Use when the user asks to train or teach the agents, to save a lesson or a correction for next time, or to see what the agents learned.
argument-hint: "[a lesson in your own words]"
---

# /flux:learn

> **Kit paths:** the kit's lessons are in `${CLAUDE_PLUGIN_ROOT}/lessons/` (`README.md` has the rules and
> the formats; one file for each kind of agent). This computer's drafts, from all its Flux projects, are in
> `~/.claude/flux-kit/LESSONS-INBOX.md`.

You do this command yourself; there is no agent for it. It changes only the inbox file, and, with the
user's yes, opens a pull request on the kit's repository. It never changes the website, and no lesson
reaches the kit that the user did not approve.

## 1. Read

1. `${CLAUDE_PLUGIN_ROOT}/lessons/README.md` and the four lessons files beside it.
2. `~/.claude/flux-kit/LESSONS-INBOX.md`: every entry still marked `Draft`, and every `Seen again`.
   An entry marked `Sent` whose lesson is now in the kit's files (its pull request was merged and the kit
   updated): change `Sent (…)` to `In the kit (<ID>)`, so the agents stop reading it twice.
3. The user wrote a lesson after the command: add it to the inbox as a draft first (README → "Drafts"),
   with **Source:** `user`. Ask one question if you cannot tell which agent it is for.

No drafts and nothing from the user: say so in one line and stop.

## 2. Prepare each lesson

- **Merge** drafts that describe the same mistake into one, and keep every place it was seen.
- **Already in the kit** (a draft that repeats a lesson, or a `Seen again` entry): no new lesson. It adds
  a date to that lesson's **Seen** line. Tell the user this lesson came back after it was written, and
  suggest moving it into the agent's own steps or the tool (README → "The life of a lesson"). That move
  is a change to the kit, made by whoever maintains it: describe it in the pull request, don't make it.
- **Rewrite it to follow the rules** in the README: a way of working with no fixed design value, an
  "Applies to" line, a "Check" line, no client or page name in the rule.
- **Cannot be made general** (it is one design's decision, or a one-off): suggest rejecting it, and say why.
- **Only adds a test to every later job** (a held key, a double click, a list with one item, a failing
  file, drafts and reordering in the admin) and has no rule for how to build: suggest rejecting it, or
  rewording it as a rule for the build agent. Its test is done once for a page, in the hardening pass.

## 3. Show them and ask

Show every lesson in plain words, numbered, each with: which agent it is for, what went wrong, the rule,
when it applies, and your suggestion (approve or reject). Then ask the user to approve, reword or reject
each one, and end your turn with that question. Never approve one yourself.

## 4. Send the approved ones

Ask once more, naming the number of lessons and the repository (the `repository` in
`${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`). On a clear yes:

```sh
gh auth status
DIR="$(mktemp -d)" && gh repo clone <owner>/<repo> "$DIR"
gh pr list --repo <owner>/<repo> --state open --search "Lessons: in:title" --json number,headRefName,url
```

**One open lessons pull request at a time**, so two people's lessons are added together and never
overwrite each other. The list shows one: add to it (`git -C "$DIR" checkout <its headRefName>`, and after
the push add a comment to it with the new rules). The list is empty: start a new branch,
`git -C "$DIR" checkout -b lessons-<YYYYMMDD-HHMM>`, and give the new pull request a title that starts
with `Lessons:`.

In that copy, add each lesson at the end of `lessons/<plan | build | animation | qa>.md` in the README's
format, with the next free ID (remove the "No lessons yet" line with the first one), and add the dates
to the **Seen** lines of lessons that came back. A file that would pass 30 lessons: say so in the pull
request and name the ones that could graduate. Then commit, push the branch and open the pull request
(`gh pr create`): the title is `Lessons: <how many> for <which agents>`; the text lists each rule in one
line.

- Change only files in `lessons/`. Never push to the main branch, and never merge the pull request.
- Never edit `${CLAUDE_PLUGIN_ROOT}` itself: it is the installed copy, and the next update replaces it.
- Nothing confidential in the pull request: no client name, private link, key or password.
- `gh` is missing, not signed in, or the push is refused: don't try another way. Write the approved
  lessons to `~/.claude/flux-kit/LESSONS-APPROVED.md` in the same format and tell the user to pass that
  file to whoever maintains the kit.

## 5. Record

In the inbox, change each entry's `Draft` to `Sent (<pull request link>)`, `Approved, not sent` or
`Rejected (<reason>)`. Never delete an entry. A `Sent` entry still works on this computer while its pull
request waits; a `Rejected` one stops working at once.

## 6. Tell the user

A few plain lines: how many lessons were sent, the pull request link, and that the agents use them once
the pull request is merged and each person has run `/flux:update` and opened a new chat.
