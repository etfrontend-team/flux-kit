# Setup, part 1: the project

Not a command: `/flux:setup` runs these steps through the setup agent, and `/flux:update` uses section 2.
The script does the work; these steps only run it and ask the one question it may need.
`<kit folder>` is the Flux kit's own folder: the agent that reads this was given its path.

## 1. Run it

From the project root (the folder with `package.json`):

```sh
sh "<kit folder>/scripts/setup-project.sh"
```

Show the user its output, shortened to what matters.

## 2. If it asks something

Ask the user **at most one question at a time**, in plain words, then run the script again with the
answer's option. Never delete or move these files any other way.

- **`OLD-KIT`** (this project still has the old copy-pasted build guide: `docs/build-kit/install.sh`,
  the guides, `.claude/skills/…`, `.claude/agents/…`): the plugin replaces them, and the project
  copies would hide the plugin's newer commands. Lines marked **EDITED** were changed in this
  project after the old kit was installed: compare each named file with the plugin's copy
  (`<kit folder>/skills/<name>/SKILL.md`, `agents/<name>.md` or `guide/<name>.md`; the old `setup-design`
  command is now `guide/SETUP-DESIGN.md`; the
  plugin's copies differ only in file paths) and tell the user in one line per file what the
  project copy has that the plugin lacks, so they can decide whether to add it to the kit. Then ask: remove the old copies? On yes, run again with
  `--remove-old-kit` (they are moved to the temp folder, not deleted).
- **`CHECK`** (client files exist and the script can't tell whose they are): ask whether they are
  an old client's files or this project's work. Run again with `--new-client` (clears them) or
  `--keep`.
