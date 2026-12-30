---
name: lessons
description: Open the lessons file in the editor - the list of what the agents learned from corrected mistakes on this computer, one line each, which every agent reads before it starts. Usage `/flux:lessons`. Use when the user asks to see, read, open, edit or delete the lessons, or what the agents learned. To send lessons to the team, `/flux:learn`.
---

# /flux:lessons

```sh
sh "${CLAUDE_PLUGIN_ROOT}/scripts/open-lessons.sh"
```

It opens `~/.claude/flux-kit/LESSONS-INBOX.md` in the editor (and makes the file, empty, if it is not
there). Then tell the user, in a few lines:

- that it is open, with the path it printed as a link; `NOT-OPENED`: give the path and say to open it by
  hand;
- how many lessons it holds (the `LESSONS` line it printed);
- how many lines have a "broken again" mark (the `BROKEN-AGAIN` line): the mistake was made again although
  the lesson was written. None: say so in a few words. Any at ×3 or more: read them from the file and say
  for each "This lesson is not working: <the line>", with the suggestion to move it into the agent's own
  steps or a check in the tool;
- that every agent reads this file before it starts, in every Flux project on this computer, so a line
  they reword or delete changes what the agents do from the next job on. `/flux:learn` tidies the list
  and sends the ones they approve to the team.

Change nothing in the file yourself.

**The last line of your reply is the next command**, so the user always knows what to type: `Next: <command>` and a few plain words on what it does. One command, the most useful one, written out in full with the page or section name so it can be copied. Only when your reply ends with a question for the user is there no `Next:` line: the question stays last. Here: `Next: /flux:learn` (tidies the list and sends the ones you approve to the team).
