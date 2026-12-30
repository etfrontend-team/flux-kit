---
name: update
description: Update the Flux kit to its newest version and refresh the kit's files in the current project (tools, CLAUDE.md rules, live page), keeping all the client's files. Usage `/flux:update`. Use when the user asks to update or upgrade the Flux kit or build guide, or to get its newest commands. Not for a design that changed in Figma (that is `/flux:setup refresh`).
---

# /flux:update

## 1. Run it

Not while an agent is working: let it finish first. From the project's root folder:

```sh
sh "${CLAUDE_PLUGIN_ROOT}/scripts/update-kit.sh"
```

It updates the kit on this computer, then this project. It never changes the website's code or the
client's files in `docs/build-kit/` (page plans, colours, QA reports).

## 2. Read what it printed

- **`UPDATED`** / **`SAME`**: the old and new version.
- **`LOCAL`**: this computer reads the kit from a folder, so there is nothing to download. If that
  folder is a copy of the team's repo, its newest changes come with `git pull` there; say so, but
  never pull, commit or change anything in that folder yourself.
- **`RECORD`**: the installed copy was behind the folder and now has the same version.
- **`RECORD-OLD`**: the installed copy could not be updated. Say why, from the lines above it, and that
  the kit in use is still the newest one, so nothing is broken.
- **`NO-PROJECT`**: only the kit was updated. Don't set the project up; `/flux:setup` does that.
- **`OLD-KIT`**: follow `${CLAUDE_PLUGIN_ROOT}/guide/SETUP-PROJECT.md`, section 2, for it (`<kit folder>` there is
  `${CLAUDE_PLUGIN_ROOT}`).
- **`moved`**: this client's files are now in `docs/build-kit/` (it was `docs/build-guide/`). Say so, and that a
  live page that is still open must be opened again with `/flux:live`. A `NOTE` about comments that still
  name the old folder: offer to correct those comments.
- **`STOP`**: say what went wrong in plain words and what to do. Don't try another way to install it.

## 3. Hand over

In a few short lines: the version now, what changed in this project, and what to do next:

1. Reload the window (Cursor or VS Code: "Developer: Reload Window") or restart Claude Code, then
   open a new chat. The new commands only show after that.
2. Type `/flux:update` once in each other project that uses the kit.

**The last line of your reply is the next command**, so the user always knows what to type: `Next: <command>` and a few plain words on what it does. One command, the most useful one, written out in full with the page or section name so it can be copied. Only when your reply ends with a question for the user is there no `Next:` line: the question stays last. Here: `Next: /flux:start` (carries on building the site, after the window is reloaded).
