#!/bin/sh
# Gets the newest Flux kit for this computer, then refreshes the kit's files in the current project.
# Run by /flux:update; by hand, from the project's root folder:  sh <kit>/scripts/update-kit.sh
# Never touches the client's files in docs/build-kit/ or the website's code.
ID="flux@flux"

command -v claude >/dev/null 2>&1 || {
  echo "STOP: the 'claude' command is not available here. In a terminal, run:"
  echo "  claude plugin marketplace update flux && claude plugin update $ID"
  exit 1
}

# One field of the installed kit. "folder" is where Claude really reads it from: a local folder
# when the kit was added from one, else the installed copy.
kit() {
  claude plugin list --json 2>/dev/null | node -e '
    let s = ""
    process.stdin.on("data", (d) => (s += d)).on("end", () => {
      let p
      try { p = JSON.parse(s).find((x) => x.id === process.argv[1]) } catch {}
      if (!p) return
      const out = {
        version: p.folderVersion || p.version, record: p.version, scope: p.scope,
        local: p.readFromFolder, folder: p.readFromFolder || p.installPath,
      }
      console.log(out[process.argv[2]] || "")
    })' "$ID" "$1"
}

BEFORE="$(kit version)"
if [ -z "$BEFORE" ]; then
  echo "STOP: the Flux kit ($ID) is not installed on this computer. See 'Install' in the kit's README."
  exit 1
fi

# 1. The kit itself
LOCAL="$(kit local)"
if [ -n "$LOCAL" ]; then
  echo "LOCAL: the kit $BEFORE is read straight from $LOCAL, so nothing was downloaded."
  # Claude reads the folder, but the install record keeps its old version until it is updated too.
  # Only the record is at stake, so a failure here must not stop the project's refresh.
  if [ "$(kit record)" != "$BEFORE" ]; then
    claude plugin marketplace update flux && claude plugin update "$ID" --scope "$(kit scope)"
    if [ "$(kit record)" = "$BEFORE" ]; then
      echo "RECORD: the installed copy is now $BEFORE too."
    else
      echo "RECORD-OLD: the installed copy still says $(kit record). The kit in use is $BEFORE."
    fi
  fi
else
  claude plugin marketplace update flux && claude plugin update "$ID" --scope "$(kit scope)" || {
    echo "STOP: the update failed, so the kit is still $BEFORE and this project was not changed."
    exit 1
  }
  AFTER="$(kit version)"
  if [ "$BEFORE" = "$AFTER" ]; then
    echo "SAME: the kit is already the newest version ($AFTER)."
  else
    echo "UPDATED: the kit went from $BEFORE to $AFTER."
  fi
fi

# 2. This project, with the NEW version's script (this file may be the old version's).
echo
if [ ! -f package.json ] || ! grep -qxF "## Starter build conventions" CLAUDE.md 2>/dev/null; then
  echo "NO-PROJECT: the kit is not set up in $(pwd), so only the kit was updated."
  exit 0
fi
# --keep: without it, a project folder that was renamed or moved looks like another client's, and
# its page plans would be cleared.
sh "$(kit folder)/scripts/setup-project.sh" --keep
