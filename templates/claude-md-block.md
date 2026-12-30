## Starter build conventions

Written by the Flux kit; `/flux:update` refreshes this section and `/flux:delete` removes it.
The shared guides (`COMPONENT-GUIDE.md` and its parts `GUIDE-*.md`, one for each job, `PLAN-FILES.md`,
`FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`) live in the plugin's `guide/` folder (its path is given at the start of each chat). This client's own files
live in `docs/build-kit/`.

- `/flux:start` runs the whole site (setup, then page after page); the commands below do one part.
- **The main chat is the manager.** While a `/flux:` command runs it only talks to the user and runs the
  agents. It never plans, opens Figma, edits a file, checks or fixes by itself, however small: the plan agent
  plans, the build agent builds (the header and footer too) and fixes, the animation agent animates, the QA
  agent checks.
- **Talk to the user in plain words.** This holds for everything the user reads: the manager's updates,
  questions and hand-overs, and what an agent writes under `QUESTIONS`, `SHOW` and `NOTES`.
  - Short sentences and everyday words. No jargon, no rule or step numbers ("the phone layout", not "§3c"),
    and a file path only when the user has to open that file.
  - Only what the user needs: what is done, what you need from them, what happens next. Leave out how you
    did it, and never say the same thing twice.
  - An update is one line. A hand-over is at most six lines. A question is one decision, its choices, and
    the one you recommend.
  - Stay on the topic (user rule, 2026-12-28). When the user asks something, the first sentence is the
    answer to exactly that. Add nothing they did not ask about; a problem they must know of is one line
    at the end.
  - Use a list or a table where it reads faster than sentences (user rule, 2026-12-28):
    - a **list** for several things of the same kind (what was fixed, what is left, the steps to take);
    - a **table** when each thing has two or more facts (page and status; section, what is wrong, who
      decides; choice, what you get, what it costs);
    - plain sentences for one fact, an update or a question. Never a table with one row, or a list of one.
  - The `description` of a command is shown on the live page: a few plain words for what it does
    ("Checking the code"), never the command itself.
- **Design-token gate:** no section or page build starts until `docs/build-kit/DESIGN-TOKENS.md` exists, all
  five boxes in its Checklist are ticked, and the Figma file being built is in its Sources
  (see FIGMA-TOKENS.md → "The gate").
- Build everything with COMPONENT-GUIDE.md (it says which of its parts holds what); `/flux:build-page`, `/flux:build-section` and `/flux:fix-section`
  hand the header, the footer and each section to the build agent (`section-builder`): one at a time, or two
  together (the header with the footer, or two sections) when `/flux:build-page` → "2a" and "2b" say it is safe.
- Page builds resume from `docs/build-kit/pages/<slug>.md`; mark each section's Status there when built.
  A plan is in parts: that file is the overview, and each section has a small file of its own in
  `pages/<slug>/` (PLAN-FILES.md says what is where). An agent reads the overview and its own section's
  file only. A plan made before kit 1.14.0 is one file and stays one.
- Pages are found through `docs/build-kit/pages/INDEX.md` and blocks through `pages/BLOCKS.md`
  (check it before deciding any section); `/flux:setup` writes them; `/flux:build-page`, `/flux:build-section` and `/flux:fix-section` use
  them, and every build keeps both up to date.
- Designer notes are requirements: every page plan runs COMPONENT-GUIDE P1b (Figma comments, notes
  beside the frames, state/loader frames, motion) into the plan's notes table, and the animation
  phase (§3b) runs before the page is marked Complete. "Comments" usually means dev-mode
  annotations; open every video/website link inside them, record full URLs, report any you can't
  open, and ask when references conflict (P1b → "Open every link").
- A content video or photo Figma does not give is looked for on the client's current public website
  before the user is asked (P1b → "Look before you ask"). The plan or build agent does that search,
  never the main chat.
- Fidelity first (COMPONENT-GUIDE §0): a section is Built only after Claude compares it with
  Figma's screenshots at every Figma width (Step 8b) and checks every other width (§3c). Two tools do
  the measuring: `pnpm figma:compare` (Figma's numbers against the site's) and `pnpm code:rules` (the
  code against the rules a pattern can prove). Their `✗` lines are fixed or explained before `Built`.
- A page is Complete only after `/flux:qa <page>` passes: fresh checker agents find problems, the
  QA agent fixes them and reports to `docs/build-kit/pages/qa/`. The header and footer (the two together) and each section get a short check as soon
  as they are built: their look against Figma and their own code. Rare cases and things for the whole site are written down, not tested, and done once in the check of the whole page at the end.
  Never QA twice what passed and has not changed: the header and footer once, right after they are built, then
  only when the user asks or their code changed; a section only if it, or a shared file it uses, changed since its last QA.
- Animations are built right after the part they belong to (a section, or the header and footer), not at the end of the page; only the ones for the whole page wait.
- Animations copy their reference (video or website) through `/flux:fix-animation` (the animation agent): measure it with
  `pnpm motion:probe`, rebuild it in the project's own animation library whatever the reference
  uses (never ask, never add its library or copy its code), and prove it with `--compare`.
- Never run `pnpm test` or `pnpm test:int` while building: they delete the local users and overwrite the Site
  settings. COMPONENT-GUIDE Step 8 has the safe code-rules test.
- Clean up when a task is done: delete the temporary output it made and no longer needs
  (`.visual/` screenshot and motion-probe folders, scratch scripts, test runs), after saving any
  numbers worth keeping in the page plan. Keep reference videos (`ref-videos/`) and QA reports.
- Read CONTENT-MODEL.md before adding a collection, and FORMS.md before adding a form.
- Lessons: every agent reads its lessons file in the kit's `lessons/` folder and this computer's
  `~/.claude/flux-kit/LESSONS-INBOX.md` before it starts. When a mistake is corrected, the agent adds one
  short, general line to that file (none when a line already covers that kind of mistake), and the line
  works at once in every Flux project on this computer. `/flux:lessons` opens the file in the editor.
  Nothing is sent anywhere by itself: `/flux:learn` (the main chat does this one itself) shows the lines to
  the user and sends the ones they approve to the kit's repository as a pull request.
- Change a command, agent, tool or guide in the Flux kit (`flux` plugin), never in this project:
  edits here are lost and don't reach other projects.
