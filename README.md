# Flux kit

A Claude Code plugin that builds a client website from its Figma design on the
Payload + Next.js + Cloudflare boilerplate. Install it once per computer. After that, every
project can use it.

## 1. Install (once per computer)

In a terminal, run:

```sh
claude plugin marketplace add etfrontend-team/flux-kit
claude plugin install flux@flux
```

Then open a new Claude Code chat. The `/flux:` commands now work in every project.

The Claude Code terminal app can also do it from the chat: `/plugin marketplace add etfrontend-team/flux-kit`,
then `/plugin install flux@flux`. The Cursor / VS Code chat panel has no `/plugin` command, so use
the terminal there.

**Updating:** `claude plugin marketplace update flux`, then `claude plugin update flux@flux`.

Also once per computer:

- Sign in to Figma in Claude Code: `/mcp` → **figma**.
- `brew install ffmpeg yt-dlp` (reference videos).
- Install the Claude in Chrome extension (it opens reference websites).
- In any project: `pnpm exec playwright install chromium` (the screenshot browser).

## 2. Start a new project

Open the project in Claude Code and type:

```
/flux:setup-project
```

It:

- copies the `pnpm visual:shoot` and `pnpm motion:probe` tools into `scripts/`;
- writes the build rules into the project's `CLAUDE.md`;
- keeps `docs/build-guide/` and screenshots out of git (the client's build files stay on your computer);
- makes `docs/build-guide/` for this client's own files;
- removes an old copy-pasted build guide, after asking you.

Then open a new chat and type `/flux:setup-design <figma link>`.

## 3. The commands

| Command | What it does |
|---|---|
| `/flux:setup-project` | Sets up the project (once, and again after a kit update) |
| `/flux:setup-design <figma link>` | Reads colours, fonts, headings and buttons from Figma, and lists every page. Once per client |
| `/flux:build-page <page>` | Builds a whole page: header and footer first, then every section, animations and QA |
| `/flux:build-section <page>: <sections>` | Builds only some sections |
| `/flux:fix-section <section> <what is wrong>` | Fixes a built section so it matches Figma again |
| `/flux:fix-animation <page> [row]` | Makes an animation move like its reference video or website |
| `/flux:qa <page>` | Checks a page, fixes what it finds and writes a report |

If another plugin uses the same command name, type the long form, like `/flux:build-page`.

## 4. How a page gets built

1. `/flux:build-page home` plans the page and shows you the plan to approve.
2. It hands each section to the **section helper**, one at a time. The helper builds the section,
   checks it against Figma at every screen size, and reports back. Each section starts with a
   clean memory, so the last section is built as carefully as the first.
3. Then animations, then `/flux:qa`, which checks and fixes the whole page.

## 5. Where things live

| Where | What | Shared? |
|---|---|---|
| This plugin, `guide/` | The build rules: COMPONENT-GUIDE, FIGMA-TOKENS, CONTENT-MODEL, FORMS, LEARN | One copy for all projects |
| This plugin, `skills/`, `agents/` | The commands and helpers | One copy for all projects |
| This plugin, `tools/` | The screenshot and animation tools (copied into each project's `scripts/`) | Master copy |
| Project, `docs/build-guide/` | This client's files: DESIGN-TOKENS.md, RULES-ADJUSTMENTS.md, `pages/` (page map, block list, page plans, QA reports), `ref-videos/` | Per client, kept out of git |

## 6. Changing the kit

Edit the files **here**, never inside a project. Edits made in a project are lost and don't reach
other projects.

- **Share a change:** raise `version` in `.claude-plugin/plugin.json`, push to GitHub, then on each
  computer run `claude plugin marketplace update flux` and `claude plugin update flux@flux`.
- **Changed a tool or the CLAUDE.md rules** (`tools/`, `templates/claude-md-block.md`): run
  `/flux:setup-project` again in each project. The tools are copied in because they use the project's
  own packages.

Check the plugin before pushing: run `claude plugin validate .` in the kit folder.

## 7. Teammates on a project (after GitHub)

Add this to the project's `.claude/settings.json` and commit it. Teammates then see a notice to
install the kit when they open the project:

```json
{
  "extraKnownMarketplaces": {
    "flux": { "source": { "source": "github", "repo": "etfrontend-team/flux-kit" } }
  },
  "enabledPlugins": { "flux@flux": true }
}
```
