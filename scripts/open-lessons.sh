#!/bin/sh
# Opens this computer's lessons file in the editor, for /flux:lessons. Makes the file first if it is not
# there. Prints the file's path, its counts, and "OPENED-WITH: <program>" or "NOT-OPENED".
FILE="$HOME/.claude/flux-kit/LESSONS-INBOX.md"

if [ ! -f "$FILE" ]; then
  mkdir -p "$(dirname "$FILE")"
  printf '# Lessons\n\n## Plan\n\n## Build\n\n## Animation\n\n## QA\n' > "$FILE"
fi
echo "FILE: $FILE"
# What the command tells the user: the lessons (new lines, and entries in the format before 1.19.0), and how
# many lines QA found broken again after they were written.
echo "LESSONS: $(grep '^- ' "$FILE" | grep -cvE '^- \*\*[^*]+:\*\*') lines, $(grep -c '^### ' "$FILE") older entries" # "- **Rule:** …" is a field of an older entry, not a lesson
echo "BROKEN-AGAIN: $(grep -c '^- .*(broken again ×[0-9]' "$FILE") lines, $(grep -cE '^- .*\(broken again ×([3-9]|[1-9][0-9])' "$FILE") of them ×3 or more"

# The editor this chat runs in comes first. Cursor and VS Code both say TERM_PROGRAM=vscode, so Cursor is
# told apart by the CURSOR_… variables only it sets.
if env | grep -q '^CURSOR_'; then FIRST=cursor; else FIRST=code; fi
app_of() { case "$1" in cursor) echo "Cursor" ;; code) echo "Visual Studio Code" ;; windsurf) echo "Windsurf" ;; esac; }
for editor in "$FIRST" cursor code windsurf; do
  # Its command, when it is installed in the shell ...
  if command -v "$editor" >/dev/null 2>&1 && "$editor" "$FILE" >/dev/null 2>&1; then
    echo "OPENED-WITH: $(app_of "$editor")"
    exit 0
  fi
  # ... and on a Mac the app itself, which needs no command.
  if [ "$(uname)" = Darwin ] && open -a "$(app_of "$editor")" "$FILE" 2>/dev/null; then
    echo "OPENED-WITH: $(app_of "$editor")"
    exit 0
  fi
done

# No editor found: the program the system uses for text files.
if command -v open >/dev/null 2>&1 && open -t "$FILE" 2>/dev/null; then echo "OPENED-WITH: the default text editor"; exit 0; fi
if command -v xdg-open >/dev/null 2>&1 && xdg-open "$FILE" >/dev/null 2>&1; then echo "OPENED-WITH: the default program"; exit 0; fi
echo "NOT-OPENED"
