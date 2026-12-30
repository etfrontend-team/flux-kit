# Lessons

How the agents learn by themselves. When a mistake is corrected, the agent writes **one short, general
rule**, so that kind of mistake is not made again: on the next section, the next page, or the next project.

Example: QA finds a heading whose font size, font weight and line height differ from Figma, and fixes it.
It writes one line:

```markdown
- Before marking a section built, compare every text with Figma: font size, font weight and line height.
```

The build agent reads that line before its next job and checks it itself, so QA does not find it again.

## Where the lessons are

| Where | What | Who has it |
|---|---|---|
| `~/.claude/flux-kit/LESSONS-INBOX.md` | The lessons learned on this computer. The agents write here | Every Flux project on this computer, at once |
| The files beside this one ([plan.md](plan.md), [build.md](build.md), [animation.md](animation.md), [qa.md](qa.md)) | The lessons the user approved for the whole team | Everyone who installs or updates the kit |

`/flux:lessons` opens the first file in the editor. It is the user's file too: they may reword or delete any
line, and the agents follow what is there.

## The file on this computer

One heading for each kind of agent, one line for each lesson. Nothing else: no dates, no story of what
happened. A line may end with a mark: ` (broken again ×2)` ("A lesson that is broken again", below) or
` (sent)` ("Lessons for the whole team").

```markdown
# Lessons

## Plan

## Build
- Before marking a section built, compare every text with Figma: font size, font weight and line height.
- Before marking a section built, compare the gap above and below it with Figma, at every Figma width.

## Animation

## QA
```

The file or its folder is not there: make them, with the four headings.

**Every agent reads the file before it starts** and follows each line under its own heading, from the moment
it is written. Nobody has to approve a line first.

| Agent | Reads the lines under |
|---|---|
| plan agent | `## Plan` |
| build agent | `## Build` |
| animation agent, motion checker | `## Animation` |
| QA agent, design checker, code checker | `## QA` and `## Build` |

## Writing a lesson

**When:** a mistake was corrected that a general rule would have prevented:

- the user corrected something already marked `Built` or `Done`;
- QA or a checker found a difference in work the builder had called finished;
- one difference took more than two rounds of fixing and measuring to remove.

**How:**

1. **Read the file first**, and the kit's file for that agent. A line there already covers this kind of
   mistake: **no new line.** The file stays the same size. The mistake was made although the line was
   there, so mark that line ("A lesson that is broken again", below).
2. A line is close but misses this case: **reword that line** so it covers both, and keep its marks. Never
   add a second line for the same kind of mistake.
3. Nothing covers it: add **one line** at the end of the list under the heading of the agent that **should
   have avoided the mistake**, not the one that found it. A spacing mistake QA fixed is a line under
   `## Build`.

**What a line says:**

- **One sentence:** what to do, and when. Plain words.
- **The kind of mistake, not the case.** Several findings of one kind are one line: a wrong font size on a
  heading and a wrong line height on a paragraph are both "compare every text with Figma".
- **A way of working, never a result.** No fixed design value: no px, ms, colour or curve. Say where to
  look and what to compare, so the value comes fresh from each design.
- **True in any project.** No client, page or section name: every project on the computer shares the file,
  and the kit is shared with the team.

**Not a lesson:** the design changed in Figma, content or a file was missing, the client decided something,
a slip the agent's own check caught in the first round, or a test for a case the design does not show (a
held key, a double click, a list with one item, a failing file): that test belongs to the hardening list of
the page (`agents/qa-agent.md`, step 4b).

**Keep it short.** At most 3 new lines from one agent's run, and at most 15 lines under one heading. A
heading that is full: merge two lines that are alike into one before adding. A long list is where the wrong
line gets applied.

**One writer at a time.** Two build agents working at the same time, and the agent that joins their work, do
not write the file: each puts its line in its report (`LESSONS-NEW`), and the manager adds it by the three
steps above. An agent working alone writes its own.

## A lesson that is broken again

QA or a checker finds a mistake that a line already covers: the line was there and the mistake was made
anyway. The agent that writes lessons in that run (the QA agent for its checkers' findings) adds a mark at
the end of **that line**, and no new line:

```markdown
- Before marking a section built, compare every text with Figma: font size, font weight and line height. (broken again ×1)
```

- Each time it happens again, raise the number: `×2`, `×3`, and so on. Once for each run, however many
  findings of that kind the run had.
- The marks sit at the very end of the line. A line that also ends with ` (sent)` keeps it:
  `… (sent) (broken again ×2)`.
- The lesson is in the kit's files, where an agent never writes: keep the count on a line of its own under
  that agent's heading in the file on this computer, `- **B-3** in the kit (broken again ×1)`.
- In a round of two, the agents report it on `LESSONS-NEW` as `broken again: <the line>`, and the manager
  marks the line.

**A line that reaches ×3 is not working as a note.** The manager tells the user at the hand-over:
*"This lesson is not working: <the line>"*, and suggests moving it into the agent's own steps
(`agents/*.md`) or, when it can be measured, a check in the tool (`tools/`). That move is a change to the
kit: the manager suggests it and never makes it. The line and its mark stay until the user decides.

## Following a lesson

1. **Figma, the designer's reference and the approved plan always win.** A lesson never overrides them. An
   agent that finds a lesson disagreeing with them follows them and says so in its report.
2. **A lesson never makes a job bigger than its own steps say.** Do what the line says while you work. A
   checker checks a line only inside what it was asked to check.

## Lessons for the whole team

Nothing leaves the computer by itself.

1. `/flux:learn` shows the user the lines of the file on this computer. The ones the user approves go to the
   kit's repository as a pull request, each added to the file beside this one for its agent as one line with
   the next free ID: `- **B-3:** <the same sentence, without its marks>` (`P-n` plan, `B-n` build, `A-n`
   animation, `Q-n` QA; never reused). A line that was sent gets ` (sent)` at its end, and still works on this computer.
2. Once that pull request is merged and the kit updated, everyone has the lesson, and `/flux:learn` removes
   the line from the file on this computer: the agents read it in the kit.
3. At most 30 lessons in one of the kit's files. A lesson marked ` (broken again ×3)` or more does not work
   as a note: whoever maintains the kit moves it into the agent's own steps (`agents/*.md`), the guide, or,
   when it can be measured, the tool (`tools/`), and deletes it from the lessons file.

## Older formats

- An entry in the file on this computer that starts with `### <date> · <agent> · …` was written before kit
  1.19.0. Follow its **Rule** line under that agent, unless its heading says `Rejected` or `In the kit`.
  `/flux:learn` rewrites these as one line each.
- A lesson in the kit's files that starts with `### <ID>:` has more lines (**Rule**, **Applies to**,
  **Check**). It works the same: follow its **Rule** where **Applies to** says.
