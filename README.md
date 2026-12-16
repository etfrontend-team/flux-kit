# Flux kit

Flux kit turns a Figma design into a working website page, using Claude Code.

You install it **once** on your computer. Then you can use it in **every** project.

---

## Quick start

| Step | When | What to do |
|---|---|---|
| 1 | Once per computer | Install the kit (below) |
| 2 | In each project | Type `/flux:start <figma link>` |

That's it. `/flux:start` sets up the project, then plans, builds, animates and checks page after page.
It stops only to ask you something or to show you a page plan. Stopped halfway? Type `/flux:start` again.

The rest of this page explains each step, and the commands for doing just one part.

---

## Step 1: Install the kit (once per computer)

Open a **terminal** and run these two lines:

```sh
claude plugin marketplace add etfrontend-team/flux-kit
claude plugin install flux@flux
```

Then open a **new** Claude Code chat. The `/flux:` commands are now ready.

> **Using Cursor or VS Code?** Run the two lines in the terminal, not in the Claude chat panel.
> The chat panel can't install plugins.

### Also once per computer

These are needed for screenshots, videos and Figma:

1. **Figma:** in Claude Code, type `/mcp`, choose **figma** and sign in.
2. **Video tools:** in a terminal, run `brew install ffmpeg yt-dlp`.
3. **Chrome:** install the **Claude in Chrome** extension.
4. **Screenshot browser:** inside any project, run `pnpm exec playwright install chromium`.

---

## Step 2: Set up the project and its design (once per project)

Open the project in Claude Code and type the command with the client's Figma link:

```
/flux:setup https://www.figma.com/design/...
```

The **setup agent** does two things, one after the other:

1. **Gets the project ready:** adds the screenshot and animation tools, the build rules in `CLAUDE.md`
   and a `docs/build-guide/` folder for this client's files (kept out of git). If the project has
   the old copied kit, it asks before removing it.
2. **Reads the design:** the colours, fonts, headings and buttons from Figma, and a list of every page.

It stops a few times to ask you something. Just answer in the chat.

You only share the Figma link **once**. If setup stops halfway, type `/flux:setup` again: it carries
on where it stopped. Only need one half? `/flux:setup-project` and `/flux:setup-design` still work.

---

## How it works together

```
You  <->  Manager (your chat)
             |
             1. Setup agent        once per project
             |
             |  then for every page:
             2. Manager            makes the plan, you approve it
             3. Section builder    one section at a time
             4. Animation agent    + motion checker
             5. QA agent           + design checker, code checker
             |
             next page
```

## Who does what

You talk only to the **manager**: the chat you type in. It starts the agents, one after the other,
and brings their questions to you.

| Agent | Its job |
|---|---|
| Setup agent | Gets the project ready and reads the design from Figma |
| Section builder | Builds one section, then a fresh one starts the next |
| Animation agent | Copies the movement of the reference. Its motion checker measures the result |
| QA agent | Fixes what its design checker and code checker find, and writes the report |

The checkers can only look, never edit, so no agent approves its own work.

---

## Watch it work: the live page

The live page opens in your browser by itself when you start a command. It shows the work as a flow
of boxes joined by lines:

- **the box that is working** is big and orange, and a card shows what it is doing and for how long;
- **click any box or section** to see its details: the task, when it started, how long it took, its last steps;
- **the list on the left** shows how many pages are done, started and pending. Click a page to see its flow;
- **yellow** means Claude is waiting for **your** answer. The card shows the question.

You can drag every box and the card. The page remembers where you put them; **Reset layout** puts them back.

Closed it? Type `/flux:live`. It runs only on your computer, and nothing is sent anywhere.

---

## Step 3: Build a page

```
/flux:build-page home
```

What happens:

1. It builds the **header and footer** first (only the first time).
2. It shows you a **plan** of the page. You approve it.
3. It builds each **section**, one by one, and checks each one against Figma.
4. The **animation agent** adds the animations, and a checker measures them against the reference.
5. The **QA agent** checks the whole page with two checkers, fixes the problems, and writes a short report.

Not sure which page is next? Type `/flux:build-page` with no page name.

If it stops halfway, type the same command again. It carries on where it stopped.

---

## All commands

| Type this | What it does | Example |
|---|---|---|
| `/flux:start <link>` | Builds the whole site: runs everything below in the right order | `/flux:start` |
| `/flux:setup <link>` | Gets the project ready and reads the design | `/flux:setup https://figma.com/…` |
| `/flux:live` | Opens the live page | `/flux:live` |
| `/flux:setup-project` | Only gets the project ready | `/flux:setup-project` |
| `/flux:setup-design <link>` | Only reads the design from Figma | `/flux:setup-design https://figma.com/…` |
| `/flux:build-page <page>` | Builds a whole page | `/flux:build-page about` |
| `/flux:build-section <page>: <sections>` | Builds only some sections | `/flux:build-section home: hero, events` |
| `/flux:fix-section <section> <problem>` | Fixes a section that looks wrong | `/flux:fix-section home hero heading too big on phone` |
| `/flux:fix-animation <page>` | Makes animations move like the reference | `/flux:fix-animation home` |
| `/flux:qa <page>` | Checks a page, fixes it, writes a report | `/flux:qa home` |
| `/flux:update` | Gets the newest kit and refreshes this project | `/flux:update` |
| `/flux:delete` | Takes the kit out of this project (asks first) | `/flux:delete` |

You can also type the short name, like `/build-page`, if no other command has the same name.

---

## Where your files are

| Folder | What's inside |
|---|---|
| `docs/build-guide/` in your project | This client's files: design tokens, page plans, QA reports, reference videos. Stays on your computer (not in git). |
| `docs/build-guide/pages/qa/` | The QA reports. Read these to see what was checked and fixed. |

---

## Something not working?

| Problem | Fix |
|---|---|
| `/flux:` commands don't show up | Open a new chat. Still missing? Run Step 1 again. |
| "/plugin isn't available" | You typed it in the chat panel. Run it in a terminal instead. |
| "Figma tools refused" | Type `/mcp` and sign in to Figma again. |
| "Project is not set up" | Type `/flux:setup <figma link>`. |
| The live page shows nothing | Open a new chat, then type `/flux:live`. It needs Node.js, which every project here already uses. |
| "Design tokens gate closed" | Type `/flux:setup <figma link>` first. |

---

## Getting updates

Type this in each project you work on:

```
/flux:update
```

Then reload the window and open a new chat. Your page plans, colours and QA reports stay as they are.

Have a version older than 1.4.0? It has no `/flux:update` yet. Run this once in a terminal, reload the
window, then type `/flux:update`:

```sh
claude plugin marketplace update flux
claude plugin update flux@flux
```

---

## Removing the kit

| Type this | What goes | What stays |
|---|---|---|
| `/flux:delete` | The kit's tools, rules and live page in this project | The website, and this client's notes |
| `/flux:delete notes` | The same, and the notes in `docs/build-guide/` | The website |
| `/flux:delete computer` | The kit itself, for every project on this computer | All files inside your projects |

It always shows you the list and asks first. What it takes out of a project is moved to a folder
beside the project, so you can put it back.

---

## For people who change the kit

- **Change things here only**, in this repo. Never change the kit's files inside a project:
  those changes get lost.
- **What's where:**
  - `skills/`: the commands
  - `agents/`: the agents (setup, section builder, animation and QA) and their checkers
  - `live/`: the live page, and the script that records what each agent is doing (called by `hooks/`)
  - `guide/`: the build rules
  - `tools/`: the screenshot and animation tools
  - `templates/`: the rules written into each project's `CLAUDE.md`
- **Before pushing:** run `claude plugin validate .` in this folder.
- **To release a change:** raise `version` in `.claude-plugin/plugin.json`, then push. Everyone
  then runs the update steps above.
- **Testing changes on your computer before pushing:** run
  `claude plugin marketplace add /path/to/flux-kit` instead of the GitHub name.
