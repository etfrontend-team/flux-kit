#!/bin/sh
# Tells Claude where the kit's shared guides are, so "follow COMPONENT-GUIDE" works in any chat.
# Silent in projects that have not run /flux:setup.
KIT="$(cd "$(dirname "$0")/.." && pwd)"
if grep -qxF "## Starter build conventions" CLAUDE.md 2>/dev/null; then
  echo "Flux kit (flux plugin): the shared build guides (COMPONENT-GUIDE.md and its parts GUIDE-*.md, one for each job, PLAN-FILES.md, FIGMA-TOKENS.md, CONTENT-MODEL.md, FORMS.md, LEARN.md) are in $KIT/guide/. COMPONENT-GUIDE.md says which part holds what: read only the part a job needs. This client's own files are in docs/build-kit/."
  if [ -d docs/build-guide ] && [ ! -d docs/build-kit ]; then
    echo "This project still has them in docs/build-guide/, the folder's old name. Before any other /flux: command, tell the user to run /flux:update, which moves them."
  fi
fi
exit 0
