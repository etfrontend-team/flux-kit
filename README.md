# Flux kit

Flux kit turns a Figma design into a working website page, using Claude Code.

You install it **once** on your computer. Then you can use it in **every** project.

---

## Quick start

| Step | When | What to do |
|---|---|---|
| 1 | Once per computer | Install the kit (below) |
| 2 | Once per project | Type `/flux:setup-project` |
| 3 | Once per client | Type `/flux:setup-design <figma link>` |
| 4 | For each page | Type `/flux:build-page <page name>` |

That's it. The rest of this page explains each step.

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

## Step 2: Set up a project (once per project)

Open the project in Claude Code and type:

```
/flux:setup-project
```

It gets the project ready:

- adds the screenshot and animation tools;
- adds the build rules to the project's `CLAUDE.md`;
- makes a `docs/build-guide/` folder for this client's files (kept out of git);
- removes the old copied kit, if the project has one (it asks first).

When it's done, **open a new chat**.

---

## Step 3: Set up the design (once per client)

Type the command with the client's Figma link:

```
/flux:setup-design https://www.figma.com/design/...
```

It reads the colours, fonts, headings and buttons from Figma, and makes a list of every page.
It may stop to ask you a few questions. Just answer in the chat.

You only share the Figma link **once**. After this, the kit finds every page by itself.

---

## Step 4: Build a page

```
/flux:build-page home
```

What happens:

1. It builds the **header and footer** first (only the first time).
2. It shows you a **plan** of the page. You approve it.
3. It builds each **section**, one by one, and checks each one against Figma.
4. It adds the **animations**.
5. It **checks the whole page**, fixes problems, and writes a short report.

Not sure which page is next? Type `/flux:build-page` with no page name.

If it stops halfway, type the same command again. It carries on where it stopped.

---

## All commands

| Type this | What it does | Example |
|---|---|---|
| `/flux:setup-project` | Gets a project ready | `/flux:setup-project` |
| `/flux:setup-design <link>` | Reads the design from Figma | `/flux:setup-design https://figma.com/…` |
| `/flux:build-page <page>` | Builds a whole page | `/flux:build-page about` |
| `/flux:build-section <page>: <sections>` | Builds only some sections | `/flux:build-section home: hero, events` |
| `/flux:fix-section <section> <problem>` | Fixes a section that looks wrong | `/flux:fix-section home hero heading too big on phone` |
| `/flux:fix-animation <page>` | Makes animations move like the reference | `/flux:fix-animation home` |
| `/flux:qa <page>` | Checks a page, fixes it, writes a report | `/flux:qa home` |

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
| "Project is not set up" | Type `/flux:setup-project`. |
| "Design tokens gate closed" | Type `/flux:setup-design <figma link>` first. |

---

## Getting updates

When the kit gets a new version, run in a terminal:

```sh
claude plugin marketplace update flux
claude plugin update flux@flux
```

Then type `/flux:setup-project` again in each project you work on.

---

## For people who change the kit

- **Change things here only**, in this repo. Never change the kit's files inside a project:
  those changes get lost.
- **What's where:**
  - `skills/`: the commands
  - `agents/`: the helpers (the section builder and the QA checkers)
  - `guide/`: the build rules
  - `tools/`: the screenshot and animation tools
  - `templates/`: the rules written into each project's `CLAUDE.md`
- **Before pushing:** run `claude plugin validate .` in this folder.
- **To release a change:** raise `version` in `.claude-plugin/plugin.json`, then push. Everyone
  then runs the update steps above.
- **Testing changes on your computer before pushing:** run
  `claude plugin marketplace add /path/to/flux-kit` instead of the GitHub name.
