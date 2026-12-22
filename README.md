# Flux kit

Flux kit builds a client's website from its Figma design, using Claude Code.

You install it once on your computer. Then it works in every project made from our site template.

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

The kit then works in this order:

1. **Setup:** asks if you want smooth scrolling, then reads the colours, fonts and page list from Figma.
2. **Header and footer:** shows you a plan, then builds them.
3. **Each page:** shows you a plan, builds the sections one by one (a section with a reference video or website gets its animation right after it is built), adds the other animations, then checks the page and fixes problems.

**Your part:** answer its questions and approve each plan.

**Did it stop halfway?** Type `/flux:start` again. It carries on from the same place.

**Want to build one page at a time?** Use these instead:

```
/flux:setup https://www.figma.com/design/...
/flux:build-page home
```

---

## 3. Watch the work

A live page opens in your browser and shows what is happening:

- **Orange:** working now.
- **Yellow:** it needs you. Go to the chat and answer.

Closed it? Type `/flux:live`.

---

## All commands

**Build**

| Type this | What it does |
|---|---|
| `/flux:start <figma link>` | Builds the whole website |
| `/flux:setup <figma link>` | Only prepares the project and reads the design |
| `/flux:build-page home` | Builds one page |
| `/flux:build-section home: hero, events` | Builds only some sections |

**Fix and check**

| Type this | What it does |
|---|---|
| `/flux:fix-section home hero heading too big on phone` | Fixes a section that looks wrong |
| `/flux:fix-animation home` | Makes the animations match the designer's reference |
| `/flux:qa home` | Checks a page, fixes problems and writes a report |
| `/flux:learn` | Shows you what the agents learned from corrected mistakes. The lessons you approve go into the kit, so the mistake is not made again in any project |

**Manage the kit**

| Type this | What it does |
|---|---|
| `/flux:live` | Opens the live page |
| `/flux:update` | Gets the newest kit |
| `/flux:delete` | Removes the kit from this project. Your website stays. It asks first |

---

## Who does the work

You only talk to the main chat. It gives the work to these agents:

| Agent | Job |
|---|---|
| Setup agent | Prepares the project and reads the design |
| Plan agent | Writes the plan you approve |
| Build agent | Builds and fixes the sections |
| Animation agent | Adds the animations |
| QA agent | Checks the page and fixes problems |

---

## The agents learn

When a mistake is corrected (by you, or by the QA agent), the agent writes a short lesson: what went wrong,
why, and what to do next time.

1. **On your computer, at once.** The lesson is saved in `~/.claude/flux-kit/LESSONS-INBOX.md`. Every agent
   reads it before it starts, in every Flux project on your computer. You do nothing.
2. **For the team, when you choose.** Type `/flux:learn`. It shows you the lessons, and sends the ones you
   keep to the kit's GitHub repository as a pull request. Nothing is sent by itself.
3. Press **Merge** on GitHub. Then everyone types `/flux:update`, and their agents have the lessons too.

Sending needs the GitHub tool, once per computer: `brew install gh`, then `gh auth login`.

---

## Where your files are

Everything the kit writes down about a client is in `docs/build-kit/` inside the project: design settings,
page plans and QA reports (`pages/qa/`).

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
