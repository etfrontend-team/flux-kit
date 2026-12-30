# Flux kit

Flux kit builds a client's website from its Figma design, using Claude Code.

You install it once on your computer. Then it works in every project made from our site template.

---

## What makes it good

- **One command builds the site.** `/flux:start` runs setup, the header and footer, and every page, one after another.
- **You only decide.** You approve each plan and answer questions. The agents do the Figma reading, the code, the checks and the fixes.
- **Built to match Figma.** A section counts as built only after it is compared with Figma at every design width and checked from 320 to 1920.
- **Animations copy the reference.** The kit measures the designer's video or website and rebuilds the same motion in our own library, then proves it with numbers.
- **It checks its own work.** Two scripts compare every number with Figma and every file with the code rules. Separate checker agents that did not build the page look at what a script cannot judge. The QA agent fixes what they find and writes a plain report.
- **Nothing is checked twice.** What already passed and has not changed is skipped, so later pages go faster.
- **It never loses its place.** Every status, question and decision is saved in the project's files. Any new chat carries on from the same point.
- **It learns from mistakes.** A corrected mistake becomes one short rule every agent reads before its next job. Rules you approve reach the whole team.
- **Safe by default.** It never deploys, never pushes, and never adds a package without asking you.
- **You can watch it.** A live page in your browser shows who is working and when it needs you.

---

## 1. Install (once per computer)

Open a **terminal** (not the Claude chat) and run:

```sh
claude plugin marketplace add etfrontend-team/flux-kit
claude plugin install flux@flux
brew install ffmpeg yt-dlp
```

Then:

1. Open a **new** Claude Code chat.
2. Type `/mcp`, choose **figma** and sign in.
3. Install the **Claude in Chrome** extension in your browser.
4. In a terminal, inside any project, run `pnpm exec playwright install chromium`.

---

## 2. Build a website

Open the project in Claude Code and type this with your Figma link:

```
/flux:start https://www.figma.com/design/...
```

The kit then works through these steps in order:

| Step | What the kit does | Your part |
|---|---|---|
| 1. Prepare the project | Adds its tools, its build rules (in `CLAUDE.md`) and the `docs/build-kit/` folder | Say if you want smooth scrolling |
| 2. Read the design | Reads the colours, fonts, sizes, headings and buttons from Figma and writes them into the CSS | Say which Figma pages are the real design, and decide colours or sizes that are almost the same |
| 3. Page map | Lists every page and its Figma frames | Check the page names and addresses |
| 4. Header and footer | Plans them, builds the two at the same time, adds their animations, then checks the two together, once for the whole site | Approve the plan |
| 5. Plan a page | Writes the page's sections and the designer's notes into a plan | Approve the plan |
| 6. Build the page | Builds the sections, two at a time when they do not share files and one by one when they do. Two scripts check each one in seconds (its numbers against Figma's, and its code against the rules), and it is compared with Figma at every screen width | Nothing, unless it asks |
| 7. Animations | Measures the designer's reference video or website and rebuilds the same motion. Each section, and the header and footer, get their animations right after they are built | Nothing, unless it asks |
| 8. QA | Checker agents look for problems, the QA agent fixes them and writes a report. Each section gets a short check right after it is built (its look against Figma and its own code), by one QA agent that goes from section to section; a last check covers the page as a whole and, once, the rarer cases the section checks wrote down | Read the short summary |
| 9. Next page | Marks the page Complete, then does steps 5 to 8 for the next page | Approve the next plan |

Steps 1 to 3 are the **setup**. They run once per project.

**Example: a hotel site with a Home and a Stay page.** You type the command. The kit sets up the project
and shows you the page map. You approve the header and footer plan, and it builds them. You approve the
Home plan, and it builds, animates and checks Home. Then it does the same for Stay, and stops.

**Your part:** answer its questions and approve each plan. It never adds a new package to the site without asking you.

**Did it stop halfway?** Type `/flux:start` again. It carries on from the same place, and first asks any question it was still waiting on.

**Want to build one page at a time?** Use these instead:

```
/flux:setup https://www.figma.com/design/...
/flux:build-page home
```

`/flux:setup` is the only setup command. It does steps 1 to 3 above.

---

## 3. Watch the work

A live page opens in your browser and shows what is happening:

- **The line at the top** says what happens now, or why the work stopped and what to do next.
- **Beside the Manager** are only the agents that work right now, each with its current step. A turning
  ring means working, three dots mean waiting for another agent.
- **Two Bolt boxes** mean two Build agents work at the same time, each on the part named in its box.
- **Yellow with a ?** means it needs you. Go to the chat and answer.
- **Idle agents** are in the row below. An agent goes back there when it finishes, with a tick when its
  part of the page is done.
- **Two bars** mean the work was stopped early, or sent no update for ten minutes. Check the chat.

Closed it? Type `/flux:live`.

---

## All commands

**Build**

| Type this | What it does |
|---|---|
| `/flux:start <figma link>` | Builds the whole website |
| `/flux:setup <figma link>` | Only the setup: prepares the project and reads the design. `/flux:setup refresh` reads it again after the designer changes colours, fonts or pages |
| `/flux:build-page home` | Builds one page |
| `/flux:build-section home: hero, events` | Builds only some sections |

**Fix and check**

| Type this | What it does |
|---|---|
| `/flux:fix-section home hero heading too big on phone` | Fixes a section that looks wrong. On a page that already passed QA, run `/flux:qa home: hero` after it for a fresh check |
| `/flux:fix-animation home` | Makes the animations match the designer's reference. A small change to a built animation ("make this hover faster") is quick: the agent measures it once, and the next QA has it checked |
| `/flux:qa home` | Checks a page, fixes problems and writes a report |
| `/flux:lessons` | Opens the lessons file in your editor: what the agents learned from corrected mistakes, one line each. You can reword or delete any line |
| `/flux:learn` | Tidies the lessons and asks you which ones to send to the team. Those go into the kit, so the mistake is not made again on anyone's computer |

**Manage the kit**

| Type this | What it does |
|---|---|
| `/flux:live` | Opens the live page |
| `/flux:update` | Gets the newest kit |
| `/flux:delete` | Removes the kit from this project. Your website stays. It asks first |

---

## Who does the work

You only talk to the main chat. It gives the work to these agents. Each has a short name, which is
what you see on the live page and in the activity list:

| Name | Agent | Job |
|---|---|---|
| Chief | Manager | The main chat: runs the agents and brings you their questions |
| Spark | Setup agent | Prepares the project and reads the design |
| Chip | Plan agent | Writes the plan you approve |
| Bolt | Build agent | Builds and fixes the sections |
| Turbo | Animation agent | Adds the animations |
| Radar | QA agent | Checks the page and fixes problems |
| Pixel | Design checker | Compares the page with Figma for Radar: what the compare script cannot judge (photo crops, overlays, hover, line breaks) |
| Byte | Code checker | Checks the code against the rules for Radar: what the rules script cannot see |
| Echo | Motion checker | Compares the animations with the reference |

The names are only for people. The commands and the guides still use the role ("the QA agent").

---

## The agents learn

When a mistake is corrected (by you, or by the QA agent), the agent writes **one short, general rule**, so
that kind of mistake is not made again.

Example: QA finds a heading whose font size, font weight and line height differ from Figma, and fixes it.
It writes one line:

> Before marking a section built, compare every text with Figma: font size, font weight and line height.

The build agent reads that line before its next job and checks it itself. If the same kind of mistake comes
up again, no new line is added: the list stays short.

1. **On your computer, at once.** The line is saved in `~/.claude/flux-kit/LESSONS-INBOX.md`. Every agent
   reads the file before it starts, in every Flux project on your computer. You do nothing.
2. **To read or change them, type `/flux:lessons`.** The file opens in your editor. Reword or delete any
   line: the agents follow what is there.
3. **For the team, when you choose.** Type `/flux:learn`. It tidies the list, shows you the lessons, and
   sends the ones you approve to the kit's GitHub repository as a pull request. Nothing is sent by itself.
4. Press **Merge** on GitHub. Then everyone types `/flux:update`, and their agents have the lessons too.

Sending needs the GitHub tool, once per computer: `brew install gh`, then `gh auth login`.

---

## Where your files are

Everything the kit writes down about a client is in `docs/build-kit/` inside the project: design settings,
page plans and QA reports (`pages/qa/`).

A page plan is one short overview (`pages/home.md`) and one small file for each section
(`pages/home/03-rooms.md`), so an agent that builds one section reads only that section. Plans made
before version 1.14.0 are one file each, and keep working as they are. After every agent, a small script
(`scripts/plan-check.mjs`) checks that nothing is missing from these files or saved in the wrong one.

The kit also adds four tools to the project (in `scripts/`), which the agents run and you can run too:

| Command | What it does |
|---|---|
| `pnpm visual:shoot` | Screenshots and measurements of a page or a section at every screen width |
| `pnpm figma:compare` | Compares Figma's numbers for a section with the site's, and lists what differs |
| `pnpm code:rules` | Checks section code against the build rules a pattern can prove |
| `pnpm motion:probe` | Measures an animation on a reference site or on ours, and compares the two |

**This folder is only on your computer. It is not in git**, so don't delete it.

---

## Update the kit

1. Type `/flux:update` in each project you work on.
2. Reload the window and open a new chat.

Your plans and reports stay as they are.

If `/flux:update` doesn't exist, your kit is very old. Run this in a terminal, reload the window, then
type `/flux:update`:

```sh
claude plugin marketplace update flux
claude plugin update flux@flux
```

---

## Something not working?

| Problem | What to do |
|---|---|
| The `/flux:` commands don't show | Open a new chat. Still missing? Do the install again |
| "/plugin isn't available" | Run the install lines in a terminal, not in the chat |
| Figma is refused | Type `/mcp` and sign in to Figma again |
| "Project is not set up" or "Design tokens gate closed" | Type `/flux:setup <figma link>` |
| The live page is empty | Open a new chat and type `/flux:live` |
