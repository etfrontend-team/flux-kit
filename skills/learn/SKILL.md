---
name: learn
description: Review the lessons the agents wrote down while building, fixing and checking, keep the list short, and send the ones the user approves to the Flux kit, so the same mistake is not made again on any teammate's computer or in any project. Usage `/flux:learn` (review the lessons) or `/flux:learn <a lesson in your own words>` (add one yourself, then review). Use when the user asks to train or teach the agents, to save a lesson or a correction for next time, or to tidy what the agents learned. To only read the lessons, `/flux:lessons` opens the file.
argument-hint: "[a lesson in your own words]"
---

# /flux:learn

> **Kit paths:** the kit's lessons are in `${CLAUDE_PLUGIN_ROOT}/lessons/` (`README.md` has the rules; one
> file for each kind of agent). This computer's lessons, from all its Flux projects, are in
> `~/.claude/flux-kit/LESSONS-INBOX.md`: one line for each lesson, under a heading for each kind of agent.

You do this command yourself; there is no agent for it. It changes only that file, and, with the user's
yes, opens a pull request on the kit's repository. It never changes the website, and no lesson reaches the
kit that the user did not approve.

## 1. Read

1. `${CLAUDE_PLUGIN_ROOT}/lessons/README.md` and the four lessons files beside it.
2. `~/.claude/flux-kit/LESSONS-INBOX.md`.
3. The user wrote a lesson after the command: add it to the file first, as README → "Writing a lesson" says
   (one general line; none if a line already covers it). Ask one question if you cannot tell which agent
   it is for.

No lines and nothing from the user: say so in one line and stop.

## 2. Tidy the file

Say what you will change before you write it, in a few lines.

- **Older entries** (they start with `### <date> · <agent> · …`): rewrite each as one line under its agent's
  heading, as README → "Writing a lesson" says, and remove the old entry. Entries about the same kind of
  mistake become **one** line. An entry marked `Rejected` or `In the kit` is removed and not rewritten. An
  entry marked `Sent (…)` becomes a line that ends with ` (sent)`.
- **Now in the kit:** a line marked ` (sent)` and whose lesson is in the kit's files (its pull
  request was merged and the kit updated): remove the line. The agents read it in the kit. It has a
  ` (broken again ×n)` mark: keep the count, as `- **<its ID>** in the kit (broken again ×n)`.
- **Alike:** lines about the same kind of mistake become one line that covers both. It keeps the highest
  ` (broken again ×n)` mark of the two.
- **Broken again:** never remove or lower a ` (broken again ×n)` mark while tidying. A line at ×3 or more is
  not working as a note: in section 3, say "This lesson is not working: <the line>" and suggest moving it
  into the agent's own steps or a check in the tool.
- **Not general:** a line that names a client, a page or a section, or holds a fixed design value: reword it
  as a way of working. One that cannot be made general (one design's decision, a one-off): suggest
  removing it, and say why.
- **Only adds a test to every later job** (a held key, a double click, a list with one item, a failing
  file, drafts and reordering in the admin): suggest removing it, or rewording it as a rule for the build
  agent. That test is done once for a page, in the hardening pass.

## 3. Show them and ask

Show every line that is not marked ` (sent)`, numbered, under its agent's name, with how often it was
broken again and your suggestion for each: send to the team, keep on this computer only, or remove. Then ask the user what to do with each one,
and end your turn with that question. Never approve one yourself.

A line the user removes is deleted from the file and stops working at once. A line the user keeps only on
this computer stays as it is.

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

In that copy, add each lesson at the end of `lessons/<plan | build | animation | qa>.md` as one line,
`- **<the next free ID>:** <the sentence, without its marks>` (remove the "No lessons yet" line with the
first one). A lesson that was broken again: say how often in the pull request's text, and for ×3 or more
suggest there that it moves into the agent's steps or the tool. A lesson
already in that file in other words: do not add it again; say so in the pull request, because a lesson that
comes back after it was written does not work as a note (README → "Lessons for the whole team", point 3).
A file that would pass 30 lessons: say so in the pull request. Then commit, push the branch and open the
pull request (`gh pr create`): the title is `Lessons: <how many> for <which agents>`; the text lists each
rule in one line.

- Change only files in `lessons/`. Never push to the main branch, and never merge the pull request.
- Never edit `${CLAUDE_PLUGIN_ROOT}` itself: it is the installed copy, and the next update replaces it.
- Nothing confidential in the pull request: no client name, private link, key or password.
- `gh` is missing, not signed in, or the push is refused: don't try another way. Write the approved
  lessons to `~/.claude/flux-kit/LESSONS-APPROVED.md`, one line each under its agent's heading, and tell
  the user to pass that file to whoever maintains the kit.

## 5. Record

In the file, add ` (sent)` to each line that went into the pull request, before a ` (broken again ×n)` mark
if it has one. It still works on this
computer while the pull request waits.

## 6. Tell the user

A few plain lines: how many lessons were sent, the pull request link, how many lines are left on this
computer, and that the team's agents use the sent ones once the pull request is merged and each person has
run `/flux:update` and opened a new chat.

**The last line of your reply is the next command**, so the user always knows what to type: `Next: <command>` and a few plain words on what it does. One command, the most useful one, written out in full with the page or section name so it can be copied. Only when your reply ends with a question for the user is there no `Next:` line: the question stays last. Here: lessons were sent: `Next: /flux:update` (once the pull request is merged, it brings the lessons to this computer's kit); nothing was sent: `Next: /flux:lessons` (opens the list).
