---
name: setup-project
description: Set up the current project for the Flux kit, once per project (and again to update it) — copies the pnpm visual:shoot and motion:probe tools into scripts/, writes the build rules into CLAUDE.md, keeps screenshots and reference videos out of git, makes docs/build-guide/ for this client's files, and removes an old copy-pasted build guide. Usage `/flux:setup-project`. Use when starting a new client project, when the user asks to set up or install the build guide or kit, or after the plugin was updated.
---

# /flux:setup-project

Runs the kit's setup script in the project and explains what it printed. The script does the
work; this command only runs it and asks the one question it may need.

## 1. Run it

From the project root (the folder with `package.json`):

```sh
sh "${CLAUDE_PLUGIN_ROOT}/scripts/setup-project.sh"
```

Show the user its output, shortened to what matters.

## 2. If it asks something

Ask the user **at most one question at a time**, in plain words, then run the script again with the
answer's option. Never delete or move these files any other way.

- **`OLD-KIT`** (this project still has the old copy-pasted build guide: `docs/build-guide/install.sh`,
  the guides, `.claude/skills/…`, `.claude/agents/…`): the plugin replaces them, and the project
  copies would hide the plugin's newer commands. Lines marked **EDITED** were changed in this
  project after the old kit was installed: compare each named file with the plugin's copy
  (`${CLAUDE_PLUGIN_ROOT}/skills/<name>/SKILL.md`, `agents/<name>.md` or `guide/<name>.md`; the
  plugin's copies differ only in file paths) and tell the user in one line per file what the
  project copy has that the plugin lacks, so they can decide whether to add it to the kit. Then ask: remove the old copies? On yes, run again with
  `--remove-old-kit` (they are moved to the temp folder, not deleted).
- **`CHECK`** (client files exist and the script can't tell whose they are): ask whether they are
  an old client's files or this project's work. Run again with `--new-client` (clears them) or
  `--keep`.

## 3. Hand over

Tell the user in a few lines what was set up, any `NOTE` lines (one-time installs per computer),
and the next step: **open a new chat** (so the updated CLAUDE.md is read), then
`/flux:setup-design <figma link>` for a new client, or `/flux:build-page` if the design is already set up.
