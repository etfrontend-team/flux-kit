#!/bin/sh
# Takes the Flux kit out of the project in the current folder. Run by /flux:delete; by hand:
#   sh <kit>/scripts/remove-project.sh                 only lists what would go, changes nothing
#   sh <kit>/scripts/remove-project.sh --yes           removes the kit, keeps the client's notes
#   sh <kit>/scripts/remove-project.sh --yes --notes   removes the notes (docs/build-kit/) too
#
# Nothing is destroyed: everything moves to a folder beside the project, with a copy of CLAUDE.md
# and package.json as they were. The website's code is never touched.
set -e

YES=""
NOTES=""
for arg in "$@"; do
  case "$arg" in
    --yes) YES=1 ;;
    --notes) NOTES=1 ;;
    *) echo "Unknown option: $arg (use --yes, --notes)"; exit 1 ;;
  esac
done

KIT="$(cd "$(dirname "$0")/.." && pwd)"
ROOT="$(pwd)"
HEADING="## Starter build conventions"

if [ ! -f package.json ]; then
  echo "STOP: no package.json here. Run this from the project's root folder."
  exit 1
fi

# pnpm scripts that setup-project.sh added. One the project changed is not ours, so it stays.
# "list" prints their names, "remove" takes them out.
pnpm_scripts() {
  node -e '
    const fs = require("fs"); const [mode, ...files] = process.argv.slice(1)
    const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"))
    const ours = files.map((f) => [f.replace(/\.ts$/, "").replace(/-/g, ":"), f]).filter(([cmd, f]) =>
      pkg.scripts?.[cmd] === `cross-env NODE_OPTIONS=--no-deprecation tsx scripts/${f}`)
    if (mode === "list") { ours.forEach(([cmd]) => console.log(cmd)); process.exit(0) }
    ours.forEach(([cmd]) => delete pkg.scripts[cmd])
    if (ours.length) fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n")
  ' "$1" $(cd "$KIT/tools" && ls ./*.ts | sed 's|^\./||')
}

# What is here. Before 1.5.0 the notes folder was docs/build-guide/.
DIR=docs/build-kit
if [ ! -d "$DIR" ] && [ -d docs/build-guide ]; then DIR=docs/build-guide; fi
paths=""
for t in "$KIT"/tools/*.ts; do
  f="scripts/$(basename "$t")"
  if [ -f "$f" ]; then paths="$paths $f"; fi
done
if [ -d .visual ]; then paths="$paths .visual"; fi
if [ -n "$NOTES" ] && [ -d "$DIR" ]; then
  paths="$paths $DIR"
elif [ -d "$DIR/live" ]; then
  paths="$paths $DIR/live"
fi
cmds="$(pnpm_scripts list)"
section=""
if grep -qxF "$HEADING" CLAUDE.md 2>/dev/null; then section=1; fi

if [ -n "$YES" ]; then echo "Removing the Flux kit from $ROOT"; else echo "LIST: would be removed from $ROOT"; fi
for p in $paths; do echo "  - $p"; done
for c in $cmds; do echo "  - package.json: the script \"$c\""; done
if [ -n "$section" ]; then echo "  - CLAUDE.md: the section \"${HEADING#\#\# }\""; fi
if [ -z "$paths$cmds$section" ]; then echo "  nothing: the kit is not in this project"; fi
if [ -z "$NOTES" ] && [ -d "$DIR" ]; then
  echo "KEPT: $DIR/ (colours, page list, page plans, QA reports, reference videos)"
  echo "  It is not in git, so this is the only copy. To remove it too: add --notes"
fi
if [ -e .claude/skills/build-page ]; then
  echo "NOTE: an old copied kit is also here (.claude/skills). /flux:setup-project removes that one."
fi
if [ -z "$YES" ]; then echo "Nothing was changed. To remove: add --yes"; exit 0; fi
if [ -z "$paths$cmds$section" ]; then exit 0; fi

# Beside the project and not in the temp folder, which empties itself: page plans can't be re-made.
BIN="$(mktemp -d "$(dirname "$ROOT")/$(basename "$ROOT")-flux-removed-$(date +%Y%m%d).XXXXXX")"
cp package.json "$BIN/package.json"
if [ -f CLAUDE.md ]; then cp CLAUDE.md "$BIN/CLAUDE.md"; fi

for p in $paths; do
  mkdir -p "$BIN/$(dirname "$p")"
  mv "$p" "$BIN/$p"
done
pnpm_scripts remove
if [ -n "$section" ]; then
  # From the heading to the next "#"/"##" heading, as setup-project.sh wrote it; then the blank
  # lines that are left at the end.
  awk -v h="$HEADING" '
    $0 == h { skip = 1; next }
    skip && /^##? / { skip = 0 }
    skip { next }
    /^$/ { blank++; next }
    { while (blank > 0) { print ""; blank-- } print }
  ' CLAUDE.md > CLAUDE.md.tmp
  mv CLAUDE.md.tmp CLAUDE.md
fi

echo
echo "Done. Everything was moved to:"
echo "  $BIN"
echo "To undo, move the files back. When you are sure, delete that folder yourself."
