#!/bin/sh
# Passes one hook event to the live page. Does nothing in projects that have no live page
# (docs/build-guide/live/), so the kit costs other projects nothing.
[ -d "${CLAUDE_PROJECT_DIR:-.}/docs/build-guide/live" ] || exit 0
node "$(dirname "$0")/../live/live.mjs" >/dev/null 2>&1
exit 0
