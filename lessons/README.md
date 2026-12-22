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
4. **True in any project.** No client, page or section name in the rule; where it was seen goes in "Seen".
5. **Short list.** At most 30 lessons a file. A long list is where the wrong one gets applied.

## A lesson (in the files here)

```markdown
### B-3: Set the line height from Figma on every text
- **Rule:** <what to do, one or two sentences>
- **Applies to:** <when; e.g. "every element that holds text">
- **Why:** <what went wrong, with the numbers, and the cause>
- **Check:** <how a checker proves it with a measurement or a file line>
- **Seen:** <YYYY-MM-DD, project and page>; again: <YYYY-MM-DD, …>
```

IDs: `P-n` plan, `B-n` build, `A-n` animation, `Q-n` QA, numbered in order and never reused.

## Drafts (in each project)

Agents never write here. They add a **draft** at the end of the project's
`docs/build-kit/LESSONS-INBOX.md` (make the file, with the heading `# Lessons inbox`, if it is not
there), and `/flux:learn` shows the drafts to the user, who approves, rewords or rejects each one:

```markdown
### <YYYY-MM-DD> · <plan | build | animation | qa> · Draft
- **Where:** <page, section or row>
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

1. **Draft** in a project's inbox.
2. **Lesson** in a file here, after the user approved it in `/flux:learn` and the pull request was merged.
3. **Seen again** after it was written: the note does not work. Move it into the agent's own steps
   (`agents/*.md`) or the guide, at the step where the decision is made; and if it can be measured, into
   the tool (`tools/`), which checks it every time.
4. **Graduated:** once it is in the steps or the tool, delete it from the lessons file. The file stays short.
