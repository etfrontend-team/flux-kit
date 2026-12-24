# Lessons

What the agents learned from mistakes that were corrected once, so they are not made again: on the next
page, in the next chat, on a teammate's computer, or in the next project. The lessons live here, in the
kit, so everyone who installs or updates the kit has the same ones.

| File | Lessons for | Read before starting by |
|---|---|---|
| [plan.md](plan.md) | Planning a page | plan agent |
| [build.md](build.md) | Building and fixing sections, the header and the footer | build agent, QA agent, design checker, code checker |
| [animation.md](animation.md) | Building and fixing animations | animation agent, motion checker |
| [qa.md](qa.md) | Checking a page | QA agent, design checker, code checker |

A lesson is filed under the agent that **should have avoided the mistake**, not the one that found it: a
spacing mistake QA fixed is a lesson for `build`.

## Rules for every lesson

1. **Figma, the designer's reference and the approved plan always win.** A lesson never overrides them.
   An agent that finds a lesson disagreeing with them follows them and says so in its report.
2. **A way of working, never a result.** No fixed design value: no px, ms, colour, curve or "always
   slides up". Write where to look and what to measure ("take the line height from Figma on every text"),
   so the value comes fresh from each design. A draft that cannot be written this way is not a lesson.
3. **Says when it applies** ("Applies to"), so an agent skips it everywhere else.
4. **True in any project.** No client, page or section name in the rule, and never a client's name
   anywhere in a lesson: the kit is shared.
5. **Short list.** At most 30 lessons a file. A long list is where the wrong one gets applied.

## A lesson (in the files here)

```markdown
### B-3: Set the line height from Figma on every text
- **Rule:** <what to do, one or two sentences>
- **Applies to:** <when; e.g. "every element that holds text">
- **Why:** <what went wrong, with the numbers, and the cause>
- **Check:** <how a checker proves it with a measurement or a file line>
- **Seen:** <YYYY-MM-DD, the kind of page or section, never a client's name>; again: <YYYY-MM-DD, …>
```

IDs: `P-n` plan, `B-n` build, `A-n` animation, `Q-n` QA, numbered in order and never reused.

## Drafts (on each computer)

Agents never write here. They add a **draft** at the end of `~/.claude/flux-kit/LESSONS-INBOX.md`, a file in
the user's home folder that every Flux project on the computer shares (make the folder and the file, with
the heading `# Lessons inbox`, if they are not there). **A draft works at once, in every project on that
computer:** every agent reads the inbox before it starts and follows each entry that is not `Rejected` or
`In the kit`, so nobody has to approve it first. Because projects of different clients share the file, a
draft never names a client. Reaching the kit, and so every other computer, is a second step (below).

**One writer at a time.** Two build agents working at the same time, and the agent that joins their work, do
not write the inbox: each puts its draft in its report, whole, and the manager adds it. An agent working
alone writes its own.

Every agent reads the whole inbox before it starts, so it must stay short. With 15 or more entries still
marked `Draft`, the manager says so at the hand-over and points to `/flux:learn`, which sorts them.

```markdown
### <YYYY-MM-DD> · <plan | build | animation | qa> · Draft
- **Where:** <the kind of page, section or row; never a client's name>
- **What went wrong:** <with numbers: Figma or reference value against ours>
- **Why:** <the cause: what was not read, not measured, unclear in the instructions, or not checked>
- **Rule:** <what to do next time, following the rules above>
- **Applies to:** <when>
- **Check:** <how a checker proves it>
- **Source:** <user correction | QA fix | checker finding | <n> rounds to match>
```

The same mistake as a lesson already in the kit: write only
`### <YYYY-MM-DD> · Seen again: <ID>` with a **Where** line. That tells the team the note is not enough.

**Write a draft when** a mistake was made that better instructions would have prevented:

- the user corrected something already marked `Built` or `Done` (the strongest sign);
- QA fixed a blocker or a must-fix (one draft for each kind of cause, not for each finding);
- a checker found something the builder had called finished;
- a difference took more than two rounds of fixing and measuring to remove.

**Not a draft:** the design changed in Figma, content or a file was missing, the client decided
something, or a one-off slip the agent's own check caught in the first round.

## The life of a lesson

1. **Draft** in the computer's inbox. The agents follow it from that moment, in every Flux project on
   that computer.
2. **Sent:** when the user chooses, `/flux:learn` shows the drafts, and sends the ones the user keeps to
   the kit's repository as a pull request. Nothing is ever sent by itself.
3. **Lesson** in a file here, once that pull request is merged. Everyone has it after `/flux:update`, and
   `/flux:learn` then marks the inbox entry `In the kit`.
4. **Seen again** after it was written: the note does not work. Move it into the agent's own steps
   (`agents/*.md`) or the guide (the part that holds that step: `guide/COMPONENT-GUIDE.md` lists them), at the step where the decision is made; and if it can be measured, into
   the tool (`tools/`), which checks it every time.
5. **Graduated:** once it is in the steps or the tool, delete it from the lessons file. The file stays short.
