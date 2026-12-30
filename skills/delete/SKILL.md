---
name: delete
description: Remove the Flux kit from the current project, or from this computer. Shows what will go and asks first; the website's code stays. Usage `/flux:delete` (this project, keeps the client's notes), `/flux:delete notes` (this project and its docs/build-kit notes) or `/flux:delete computer` (uninstall the kit for every project).
disable-model-invocation: true
argument-hint: "[notes | computer]"
---

# /flux:delete

Removes the **kit**, never the website: pages, blocks, content and images stay. If the user wants to
delete a page or a section of the site, this is the wrong command: say so and stop.

Always two steps: **show, then ask**. Typing the command is not the yes. Never remove anything with
your own `rm` or `mv`; only the commands below.

## This project: `/flux:delete` or `/flux:delete notes`

Not while an agent is working. From the project's root folder:

1. List it (changes nothing). Add `--notes` only if the user said `notes`:

   ```sh
   sh "${CLAUDE_PLUGIN_ROOT}/scripts/remove-project.sh"
   ```

2. Show the list in plain words, and what is kept. With `--notes`, say clearly that the page plans,
   colours and QA reports are not in git, so this is the only copy. Nothing to remove: say so and stop.
3. End your turn with one question that names the project and says whether the notes go too.
4. On a clear yes, run the same command with `--yes` added.
5. Tell the user what was removed, the full path of the folder it was moved to, and that
   `/flux:setup` puts the kit back (with the notes kept, it carries on from them).

## This computer: `/flux:delete computer`

1. Say what it means: every `/flux:` command disappears in **all** projects on this computer. Files
   inside projects stay; to clean a project, `/flux:delete` must run there **first**.
2. End your turn with the question: uninstall the Flux kit from this computer?
3. On a clear yes:

   ```sh
   claude plugin uninstall flux@flux
   ```

4. Tell the user to reload the window, and how to get it back, in a terminal:
   `claude plugin install flux@flux`.

**The last line of your reply is the next command**, so the user always knows what to type: `Next: <command>` and a few plain words on what it does. One command, the most useful one, written out in full with the page or section name so it can be copied. Only when your reply ends with a question for the user is there no `Next:` line: the question stays last. Here: the kit was removed from the project: `Next: /flux:setup` (puts the kit back, and carries on from the notes if they were kept); from the computer: no `Next:` line, only the terminal command above.
