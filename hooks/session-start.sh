#!/bin/sh
# Tells Claude where the kit's shared guides are, so "follow COMPONENT-GUIDE" works in any chat.
# Silent in projects that have not run /setup-project.
KIT="$(cd "$(dirname "$0")/.." && pwd)"
if grep -qxF "## Starter build conventions" CLAUDE.md 2>/dev/null; then
  echo "Flux kit (flux plugin): the shared build guides (COMPONENT-GUIDE.md, FIGMA-TOKENS.md, CONTENT-MODEL.md, FORMS.md, LEARN.md) are in $KIT/guide/. This client's own files are in docs/build-guide/."
fi
exit 0
