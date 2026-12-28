#!/bin/sh
# Sets up the project in the current folder for the Flux kit (`flux` plugin). Safe to run again: it
# updates, never duplicates. Run by /flux:setup; by hand:
#   sh <kit>/scripts/setup-project.sh [--new-client | --keep] [--remove-old-kit]
#
# 0. Moves this client's files from docs/build-guide/ (the folder's name before 1.5.0) to docs/build-kit/
# 1. Finds an old copied kit (install.sh era) and, with --remove-old-kit, moves it away
# 2. Copies the tools into scripts/ and adds their pnpm scripts -> pnpm visual:shoot, pnpm motion:probe,
#    pnpm figma:compare, pnpm code:rules
# 3. Adds or refreshes the "Starter build conventions" section of CLAUDE.md
# 4. Keeps docs/build-kit/ (this client's build files) and screenshots out of git
# 5. Makes docs/build-kit/ for this client's files, and clears a previous client's files
#    (--new-client clears them anyway, --keep keeps them; only needed when it prints CHECK)
# 6. Adds the live page that shows what each agent is doing -> /flux:live
set -e

MODE=""
REMOVE_OLD=""
for arg in "$@"; do
  case "$arg" in
    --new-client|--keep) MODE="$arg" ;;
    --remove-old-kit) REMOVE_OLD=1 ;;
    *) echo "Unknown option: $arg (use --new-client, --keep or --remove-old-kit)"; exit 1 ;;
  esac
done

KIT="$(cd "$(dirname "$0")/.." && pwd)"
ROOT="$(pwd)"
GUIDE="$ROOT/docs/build-kit"
VERSION="$(node -p 'require(process.argv[1]).version' "$KIT/.claude-plugin/plugin.json" 2>/dev/null || echo "?")"

if [ ! -f package.json ]; then
  echo "STOP: no package.json here. Run this from the project's root folder."
  exit 1
fi
echo "Flux kit $VERSION -> $ROOT"
echo

# Moved, not deleted: the system temp folder empties itself, and a wrong guess can still be undone.
TRASH=""
trash() {
  if [ -z "$TRASH" ]; then
    tmp="${TMPDIR:-/tmp}"
    TRASH="$(mktemp -d "${tmp%/}/flux-kit-old-$(date +%Y%m%d).XXXXXX")"
  fi
  mkdir -p "$TRASH/$(dirname "$1")"
  mv "$1" "$TRASH/$1"
}

# 0. The folder's name before 1.5.0. Both with client files: can't tell which is right, so a person decides.
OLD_DIR="docs/build-guide"
if [ -d "$OLD_DIR" ]; then
  for f in pages ref-videos DESIGN-TOKENS.md RULES-ADJUSTMENTS.md; do
    if [ -f "$GUIDE/$f" ] || [ -n "$(ls -A "$GUIDE/$f" 2>/dev/null)" ]; then
      echo "STOP: $OLD_DIR/ and docs/build-kit/ are both here, and docs/build-kit/$f has files in it."
      echo "  Nothing was changed. Keep the right one as docs/build-kit/, move the other away, and run this again."
      exit 1
    fi
  done
  # What is left in docs/build-kit/ can only be the live page and empty folders, which are made again below.
  if [ -e "$GUIDE" ]; then trash docs/build-kit; fi
  mv "$OLD_DIR" "$GUIDE"
  # The notes name their own folder. Not the old kit's files: step 1 knows those by their fingerprint.
  for f in "$GUIDE/DESIGN-TOKENS.md" "$GUIDE/RULES-ADJUSTMENTS.md" $(cd "$GUIDE" && find pages -name '*.md' 2>/dev/null | grep -v ' ' | sed 's|^|docs/build-kit/|'); do
    if [ -f "$f" ] && grep -q "$OLD_DIR" "$f"; then
      sed "s|$OLD_DIR|docs/build-kit|g" "$f" > "$f.tmp" && mv "$f.tmp" "$f"
    fi
  done
  echo "moved    $OLD_DIR/ -> docs/build-kit/ (the folder's new name, with all its files)"
  left="$(grep -rIl "$OLD_DIR" src scripts/seed 2>/dev/null || true)"
  if [ -n "$left" ]; then echo "NOTE: comments in these files still name $OLD_DIR/:"; echo "$left" | sed 's/^/  - /'; fi
  echo
fi

# 1. Old kit: the copy-paste build guide put these in the project. The plugin replaces them, and
#    project copies of the commands would hide the plugin's newer ones.
OLD_SKILLS="setup-design build-page build-section fix-section fix-animation qa"
OLD_AGENTS="qa-design-checker qa-code-checker qa-motion-checker section-builder"
OLD_GUIDE="COMPONENT-GUIDE.md FIGMA-TOKENS.md CONTENT-MODEL.md FORMS.md LEARN.md README.md INSTALL.md install.sh skills agents tools"
old=""
for s in $OLD_SKILLS; do [ -d ".claude/skills/$s" ] && old="$old .claude/skills/$s"; done
for a in $OLD_AGENTS; do [ -f ".claude/agents/$a.md" ] && old="$old .claude/agents/$a.md"; done
for g in $OLD_GUIDE; do [ -e "docs/build-kit/$g" ] && old="$old docs/build-kit/$g"; done
if [ -n "$old" ]; then
  if [ -n "$REMOVE_OLD" ]; then
    for f in $old; do trash "$f"; done
    echo "removed  old copied kit (the plugin replaces it):"
    for f in $old; do echo "  - $f"; done
    echo "  moved to $TRASH; the computer empties that folder by itself"
  else
    echo "OLD-KIT: this project still has the old copied build guide. The plugin replaces these:"
    # old-kit-hashes.txt holds the fingerprints of every released old-kit file. A file that
    # matches none of them was edited in this project, so its edits may need keeping.
    for f in $old; do
      edited=""
      for g in $(find "$f" -type f ! -name .DS_Store); do
        h="$(shasum -a 256 "$g" 2>/dev/null || sha256sum "$g")"
        grep -qx "${h%% *}" "$KIT/scripts/old-kit-hashes.txt" || edited="$edited $g"
      done
      if [ -n "$edited" ]; then
        echo "  - $f   (EDITED in this project, check before removing:$edited)"
      else
        echo "  - $f"
      fi
    done
    echo "  Remove them (moved to the temp folder, not deleted):  add --remove-old-kit"
  fi
  echo
fi

# 2. Tools: they import the project's own packages (playwright, tsx), so they must sit inside the
#    project. Committed in scripts/, so teammates have them. An existing pnpm script is left alone.
mkdir -p scripts
for t in "$KIT"/tools/*.ts; do
  file="$(basename "$t")"
  cmd="$(basename "$t" .ts | sed 's/-/:/')"   # visual-shoot.ts -> visual:shoot
  if [ -f "scripts/$file" ] && cmp -s "$t" "scripts/$file"; then
    state="up to date"
  elif [ -f "scripts/$file" ]; then
    state="updated"
  else
    state="installed"
  fi
  cp "$t" "scripts/$file"
  node -e '
    const fs = require("fs"); const [cmd, file] = process.argv.slice(1)
    const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"))
    pkg.scripts = pkg.scripts || {}
    if (pkg.scripts[cmd]) process.exit(0)
    pkg.scripts[cmd] = `cross-env NODE_OPTIONS=--no-deprecation tsx scripts/${file}`
    fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n")
  ' "$cmd" "$file"
  echo "tool     pnpm $cmd $state (scripts/$file)"
done

# 3. CLAUDE.md: replace the section if it exists (up to the next "#"/"##" heading), else append it.
HEADING="## Starter build conventions"
BLOCK="$KIT/templates/claude-md-block.md"
grep -qxF "$HEADING" "$BLOCK" || { echo "ERROR: $BLOCK has no '$HEADING' heading"; exit 1; }
touch CLAUDE.md
if grep -qxF "$HEADING" CLAUDE.md; then
  awk -v h="$HEADING" -v block="$BLOCK" '
    $0 == h { while ((getline l < block) > 0) print l; skip = 1; next }
    skip && /^##? / { skip = 0; print ""; }
    !skip
  ' CLAUDE.md > CLAUDE.md.tmp
  if cmp -s CLAUDE.md CLAUDE.md.tmp; then
    rm CLAUDE.md.tmp
    echo "CLAUDE.md  conventions section up to date"
  else
    mv CLAUDE.md.tmp CLAUDE.md
    echo "CLAUDE.md  conventions section updated"
  fi
else
  printf '\n' >> CLAUDE.md
  cat "$BLOCK" >> CLAUDE.md
  echo "CLAUDE.md  conventions section added"
fi

# 4. .gitignore
add_ignore() {
  if ! grep -qxF "$1" .gitignore 2>/dev/null; then
    printf '\n# %s\n%s\n' "$2" "$1" >> .gitignore
    echo ".gitignore  $1 added"
  fi
}
add_ignore "/.visual/" "pnpm visual:shoot and motion:probe output (local, re-made on every run)"
# docs/build-kit/ is local only: its own .gitignore ("*") keeps the whole folder, and itself,
# out of git, so the project's root .gitignore needs no line for it.
mkdir -p "$GUIDE"
if [ ! -f "$GUIDE/.gitignore" ] || ! grep -qx '\*' "$GUIDE/.gitignore"; then
  printf '# Local only: keeps this folder (and this file) out of git. Written by /flux:setup.\n*\n' > "$GUIDE/.gitignore"
  echo "docs/build-kit/.gitignore  added (the folder stays out of git)"
fi

# 5. This client's files: pages/ (page plans, INDEX.md, BLOCKS.md, QA reports), ref-videos/,
#    DESIGN-TOKENS.md, RULES-ADJUSTMENTS.md. .project records the project folder they were made in.
#    Same folder = a re-run, so they stay. Another folder = copied from an old client, so they are
#    cleared. No record = can't tell, so it asks instead of guessing.
STAMP="$GUIDE/.project"
CLIENT_FILES="pages ref-videos DESIGN-TOKENS.md RULES-ADJUSTMENTS.md"
mkdir -p "$GUIDE"

has_client_files() {
  [ -n "$(ls -A "$GUIDE/pages" 2>/dev/null)" ] || [ -n "$(ls -A "$GUIDE/ref-videos" 2>/dev/null)" ] ||
    [ -f "$GUIDE/DESIGN-TOKENS.md" ] || [ -f "$GUIDE/RULES-ADJUSTMENTS.md" ]
}

clear_client_files() {
  echo "cleared  previous client's files:"
  for f in $CLIENT_FILES; do
    if [ -e "$GUIDE/$f" ]; then
      trash "docs/build-kit/$f"
      echo "  - docs/build-kit/$f"
    fi
  done
  echo "  moved to $TRASH; the computer empties that folder by itself"
}

installed_in="$(cat "$STAMP" 2>/dev/null || true)"
echo
if ! has_client_files; then
  echo "$ROOT" > "$STAMP"
  echo "clean    no previous client's files"
elif [ "$MODE" = "--new-client" ]; then
  clear_client_files
  echo "$ROOT" > "$STAMP"
elif [ "$MODE" = "--keep" ] || [ "$installed_in" = "$ROOT" ]; then
  echo "$ROOT" > "$STAMP"
  echo "kept     this project's page plans, design tokens and videos"
elif [ -n "$installed_in" ]; then
  echo "found    files from another project ($installed_in)"
  clear_client_files
  echo "$ROOT" > "$STAMP"
else
  echo "CHECK: these client files exist, and this setup can't tell whose they are:"
  for f in $CLIENT_FILES; do
    if [ -e "$GUIDE/$f" ]; then echo "  - docs/build-kit/$f"; fi
  done
  echo "  Old client's files:   add --new-client   (clears them)"
  echo "  This project's work:  add --keep         (keeps them; won't ask again)"
fi
mkdir -p "$GUIDE/pages" "$GUIDE/ref-videos"

# 6. The live page (docs/build-kit/live/): the kit's hooks only record activity when it exists.
if CLAUDE_PROJECT_DIR="$ROOT" node "$KIT/live/live.mjs" init; then
  echo "live     docs/build-kit/live/index.html ready (/flux:live opens it)"
fi

echo
[ -d "$HOME/Library/Caches/ms-playwright" ] || [ -d "$HOME/.cache/ms-playwright" ] || \
  echo "NOTE: pnpm visual:shoot needs Playwright's browser. Run once per computer: pnpm exec playwright install chromium"
command -v ffmpeg >/dev/null 2>&1 || echo "NOTE: reference videos need ffmpeg and yt-dlp. Run once per computer: brew install ffmpeg yt-dlp"
echo "Done."
