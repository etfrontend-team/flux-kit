<!-- kit:added -->
# Component guide: plan a page

> One part of the component guide (the list of parts is at the top of `COMPONENT-GUIDE.md`). Here: §3 P1 to P4, and Step 0. Where a plan is saved: `PLAN-FILES.md`.
> Every rule is word for word as it was in the single guide; "this guide", "above" and "below" mean all the parts.

<!-- /kit:added -->
## 3. Page mode (when the link is a whole page)

A page in this boilerplate is **not a component**. It is a `Pages` document in the CMS whose
`layout` is a stack of blocks. So a full Figma page becomes: *several blocks* (some reused, some
new) + *one page created in the admin* that stacks them. Never build a page as one big block or
one big component.

### P1 — Split the page into sections

Run `get_metadata` on the page link (it lists the child frames). Do **not** run
`get_design_context` on the whole page — it is huge and loses detail. Each direct child band with
its own background or vertical padding is one section. Then fetch each section on its own node ID.

### P1b — Collect designer notes, states and motion (never skip)

Designers put instructions **beside** the design, not in it. `get_metadata` and
`get_design_context` on a section node do not return them, so a build that only reads sections
misses them. **Every designer instruction is a requirement**, exactly like a colour or a font size.
Collect all four kinds before P2:

1. **Figma comments.** Run `get_comments` on the file (one call covers it). Keep every
   **unresolved** comment anchored on, or positioned over, this page's frames (desktop and mobile)
   or the header/footer. If you can't tell where one belongs, keep it and mark it `ask`. Read the
   replies too: they often change the original request. Resolved comments are done; skip them.
2. **Notes on the canvas.** Run `get_metadata` on the **page/canvas** (e.g. `0:1`), not only the
   design frame. It lists the frame's siblings. Text layers, stickies, sections or frames named
   like *Note*, *Annotation*, *Dev*, *Info*, *Instruction*, *Interaction*, *Animation*, *Scroll*,
   *Hover*, or text set in a non-brand font (often Inter/grey) are designer notes. Read each one
   with `get_design_context` on **that note node only** (small). Dev Mode annotations shown in a
   section's `get_design_context` count too: copy them into the table when you see them.
   **When a user says "comments", they usually mean these annotations and canvas notes**, not
   only `get_comments` threads. An empty `get_comments` result never means "no instructions":
   annotations come back as `data-annotations` in `get_design_context`, so read them on every
   frame the user linked, and on the state frames beside it (e.g. a "Button States" board).
3. **Extra frames that are states, not sections.** Every other top-level frame on the page:
   loader/preloader, menu-open, dropdown, hover/active/focus, modal, popup, form success/error,
   cookie banner, sticky/scrolled header, empty states. Each one gets a row; none is "just a
   mock-up" unless the user says so.
4. **Prototype and motion.** Note any frame with prototype interactions (on click / hover /
   after delay / while scrolling, smart-animate). If a section's `get_design_context` reports
   motion or tells you to call `get_motion_context`, add a row; the motion itself is read in §3b.

**Two kinds of video: where it sits in Figma decides what it is.**

| Where the video is in Figma | What it means | What to do |
|---|---|---|
| A **link in a comment, annotation or note** | A **reference**: it shows how the block should move or animate. It is never shown on the site. | Download it **as it is, never compressed or resized** (full quality and frame rate are what make frame-by-frame timing accurate) into `docs/build-kit/ref-videos/<page-slug>/`, and study it frame by frame (below). |
| **Inside the block itself** (a layer with a video fill) | **Content**: the client wants this video shown in that block. | Find its file ("Look before you ask" below), compress it, and load it into Payload through the seed script (Step 7b → "Videos"). |

**Look before you ask: a content video or photo Figma does not give** (user rule, 2026-12-29).

Figma never hands over the file of a video placed in a block: its exports give only a still
photo of it. A content photo can be missing too (a placeholder, a note asking for the client's
real photo), or be too small: smaller than the block shows it in Figma's desktop frame. The file
is often on the client's current public website already, so look there before the user is asked:

1. **Find the client's current public website.** Take its address from the project's files or the
   user's answers, else search for it. Make sure it is really this client's site (the name, the
   logo and the place match the design), not one with a similar name.
2. **Look through every page in its sitemap**, not only the page being planned: the same video
   can be on another page. `<site>/sitemap.xml`, or the `Sitemap:` line of `<site>/robots.txt`,
   lists the pages; with no sitemap, follow the links of the menu and the footer. In each page
   look for video files and embeds (`<video>`, `<source>`, `poster=`, `.mp4`, `.webm`, `.m3u8`,
   `<iframe>`), and for a photo `<img>`, `srcset` and background images. A page that loads its
   media with a script: open it in the browser (Claude in Chrome) and read the addresses there.
3. **Compare each candidate with Figma's still.** Take frames from the candidate with `ffmpeg` and
   look at them beside the still. The picture must match: the same scene, framing and details.
   The same subject or a file name that fits is not enough. If nothing matches, say so, and never
   use a similar video or photo instead.
4. **Take only files the site serves openly** to every visitor. Never get around a login or a
   protection. No stock previews, and nothing with a watermark. For a YouTube or Vimeo embed,
   write down its address and do not download it.
5. **Save the largest matching version, untouched** (not compressed, resized or trimmed), in
   `docs/build-kit/ref-videos/<page-slug>/content/`, apart from the designer's reference videos.
   Check it with `file` and `ffprobe` ("Open every link" below, step 2).
6. **Write it in the plan's notes table** (Phase `content`): the source address in full, the saved
   file's path, its length, pixel size and file size, whether it is smaller than in Figma, and
   "the client must confirm the rights". For a photo there is no length.
7. **Ask the user for the file only when this finds nothing, or only a version that is too
   small.** Say where you looked: the site and how many of its pages. The row is then `Asked`. A
   smaller version may be used until the original arrives; with nothing found, seed the still.
   Both are listed as "video not yet supplied" (or "photo not yet supplied") in P7.

This search takes one file and nothing else: the current site's layout, text and behaviour are
not the design. A video linked in a designer's note or comment stays a reference for movement
(the table above), also when it shows the same scene: it is never content for the site.

**Open every link in a note, comment or annotation (never skip).** A link ("See the reference",
"like this", `[Video]`, `[Website]`) *is* the instruction; the words around it are only a pointer.
For each one:

- **Video** (Google Drive, Loom, Dropbox, an attached `.mov`/`.mp4`): download it yourself, then
  step through it frame by frame. Do not ask before a download: say in your report which links
  you downloaded and how. Never ask the user to download it for you unless every route below has
  failed.
  1. **Download it as it is** (no compressing, resizing or trimming: only the extension may be
     fixed, step 2) into `docs/build-kit/ref-videos/<page-slug>/<section>-<what>.<ext>`
     (gitignored: these files run to hundreds of MB).
     - *Google Drive* (`drive.google.com/file/d/<ID>/view…`): take `<ID>` from the URL and run
       `curl -sSL -o <file> -w "%{http_code} %{content_type}\n" "https://drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t"`.
       This works when the file is shared as "Anyone with the link". If a Drive connector is
       connected, `get_file_metadata` + `download_file_content` also reach files shared only
       with the user.
     - *Loom, Vimeo, YouTube, Dropbox*: `yt-dlp -o <file> "<url>"` (`brew install yt-dlp` if
       missing). A direct `.mp4`/`.mov` link: plain `curl -sSL -o <file> "<url>"`.
  2. **Check it is a video**, not a sign-in page: `file <file>` and
     `ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of compact <file>`.
     An HTML result means the file is private: go to step 2b straight away, without asking. Fix
     the extension to the real format (Drive often serves a `.mov`).
  2b. **A private file: download it through the user's signed-in Chrome, straight away.** The
     user has agreed to this once for every project, so do not ask first.
     - Open the file's download address in a new tab with Claude in Chrome (for Google Drive:
       `https://drive.google.com/uc?export=download&id=<ID>`; when Drive shows a "can't scan
       this file" page, press its download button). Wait until the file is whole in the user's
       Downloads folder (no `.crdownload` left), move it into `ref-videos/` under the name from
       step 1, close the tab, and check it again as in step 2.
     - Limits: open only links that come from the designer's notes of this project. Only
       download the file: never change, share, move or delete anything in the account, never
       open other files or folders, and never type a password or approve a sign-in.
     - An agent without the browser tool does not ask the user either: it lists the links in its
       report under `PRIVATE-LINKS`, and the main chat downloads them this way at once and
       continues the agent.
     - **Ask the user only when this fails** (Chrome is not connected or not signed in, the
       account has no access to the file, or the download does not arrive). Then put every
       failed link in ONE question, with the note it belongs to and what happened, and offer:
       the user downloads the files and says when they are in Downloads; or the owner shares
       them with "Anyone with the link"; or the user connects the Drive connector.
  3. **Look at it, in the scratchpad.** Make a contact sheet first to see the whole sequence
     (`ffmpeg -i <file> -vf "fps=1/3,scale=480:-1,tile=4x3" -frames:v 1 contact.png`), then
     extract only the transition at full rate (`ffmpeg -ss <start> -to <end> -i <file> -vf fps=30 frame_%03d.png`).
     Note what moves, direction, distance, duration, delay, easing, stagger.
  4. **Record** the full URL *and* the local path in the References column. If the video shows
     options the note doesn't choose between (e.g. a picker of transition styles), that is a
     conflicting reference: ask the user (below).
- **Website**: open it in the browser (Claude in Chrome), find the element, trigger the
  behaviour, and measure it with `pnpm motion:probe <url> --selector "<css>" --trigger <t>`
  (frame-by-frame timing, curve, distances and the site's own CSS / GSAP values, whatever library
  it uses; `agents/animation-agent.md` in the kit → step 1).
- **Can't open it** (step 2b failed for a private file, the site blocks automation, no browser
  tool at all): say so to the user **straight away**, name the link, and ask for access or a
  screen recording. Never fall back to
  a guessed timing silently. What to build from while a link is closed: "The designer's references come
  first" below.

**A note with both a video and a website: each one has its own job.**

| Source | Use it for |
|---|---|
| The **note's words** | What to copy, and what to change ("half the speed", "2°"). A change with a number applies on top of whatever you measure; a softening word without one ("more subtle") changes nothing until the user gives a number (traps below). |
| The **video** | *Which* animation the designer means (a site has many) and *what* happens, in order: what moves, which way, in what sequence. Timing from frames is only approximate (at 60 fps, 30 frames = 0.5 s). |
| The **website** | The *exact* values: duration, easing, distance, delay, stagger, and the scroll point where it starts, read from the computed styles or the site's scripts while triggering it the same way as in the video. |

Build from the website's values, shaped by the video's sequence, then apply the note's changes.
**If the video and the website disagree** (the site has usually changed since the recording),
**the website wins**, when it is the designer's own (below). No need to ask. Write the difference and
"website used" in the row's References column, and mention it in the hand-over.

**The designer's references come first: a stand-in never beats them** (user rule, 2026-12-29).

- **The designer's own website** is the one linked for this movement: in this row's note, or given by the
  user for this row. Only that website gives the exact values and wins over the video.
- **That website cannot be opened, but the video can:** take the timing and the strength (how far, how
  pale, how big) from the video, frame by frame (trap "A video with no website" below), and write
  `from video` in the row. Tell the user the website did not open ("Can't open it" above), and go on.
- **A website the designer did not link for this movement** (another page of the same site, a site linked
  for another row, one you found yourself) is only a **stand-in**. Use it only when none of the designer's
  references for this row can be opened, and write `stand-in, not the reference` beside its values in the
  row. The row is still `Asked` for the access, so a stand-in never passes as the reference. It never wins
  over a reference of the designer's, also not over a video's rougher timing.
- **A private video saved after the plan was made** (through the signed-in Chrome, or by the user): measure
  it before anything is built for the row, and replace every stand-in value with what it shows.
- **No new question for that.** Values measured from the designer's reference are what the designer asked
  for. Only when the user chose a different value themselves (the row says so): keep the user's value, and
  the difference is a question ("Conflicting references" below).

Example: a hover was planned from a stand-in as 50% in 500ms. The designer's video, saved later, shows
about 43% in 100ms. Build 43% in 100ms, and write both in the row.

**Four traps that made Home's motion differ from its references (2026-12-14; the animation agent has
the same list in its step 1c):**

- **A softening word without a number** ("more subtle", "less dramatic", "slower"): copy the
  reference **at full strength**. Never pick a fraction yourself. Write in the row "note says
  '<words>'; built as the reference, no number given" and list it in the hand-over so the user
  can give a number. Only a number in the note ("half the speed", "2°") changes the measurement.
- **A video that shows several options** (a picker of styles, a before/after): first look for the
  one that is **selected or playing** in the video (a highlighted button, a marker) and build
  that. If none is clearly chosen, ask, and while waiting mark the row and the section's Status
  **`Provisional (not the reference)`**, so the stand-in can never pass as done.
- **A video with no website:** it is still measurable. Pull frames with `ffmpeg` (60 fps,
  greyscale, small) and track the moving thing per frame (an edge, a position, a brightness):
  the distances, drift and dimming as shares of the screen. Check whether the motion **follows
  the scroll** (it stops whenever the scroll stops in the recording) or **runs on a timer** (it
  keeps going at a steady pace): scroll-linked motion is built with `useScroll`/`useTransform`,
  never as a timed transition. Write the measured numbers in the row.
- **Only part of the motion copied.** Before building, write in the row a list of **everything
  that moves** in the reference (photo, text, each line of text, labels, lines, buttons, overlays)
  and measure each one; a row is `Done` only when every item on that list matches. On Home the
  photos were measured and the text was left on an old timed fade, so the user had to report it.

Record every URL **in full** in the notes table's **References** column, with what was measured
from each one. Later chats rebuild from this file, so a paraphrase like "video on the designer's
Drive" loses the reference for good.

**Conflicting references: stop and ask.** If two references disagree (a designer reference vs a
live site the user names, two annotations, a reference vs the static frame), list the
differences and ask the user which wins, per behaviour. Never pick one yourself, and never let a
later request silently overwrite a row that was built from a designer reference: write the
decision and who made it in the row.

Write them into the plan's **Designer notes & behaviour** table (P3), one row per instruction:

| # | Source | Node | What it asks (quote or close paraphrase) | References (full URLs, opened? what was measured) | Applies to | Phase | Status |
|---|---|---|---|---|---|---|---|
| N1 | comment | `12:34` | "Header turns solid after 80px of scroll" | — | header | header-footer | To do |
| N2 | canvas note | `12:90` | "Logos scroll on a loop, slow" | — | section 2 | animation | To do |
| N3 | frame | `12:77` Loader | Logo fade-in loader before the page | — | site-wide | animation | To do |
| N4 | comment | `12:55` | "Use the client's real photos here" | `https://example.com` looked through (all 24 pages of its sitemap): no photo matches Figma's | section 3 | ask | Asked: the client's photos for section 3 |
| N5 | annotation | `12:60` | Link hover: "the line animates in like this" | `https://drive.google.com/file/d/…` opened: draws L→R, 500ms ease-out; `https://example.com/offers` opened: same, exits to the right | header | header-footer | To do |

**Phase** is where it gets built: `section` (in that section's build chat), `header-footer`,
`animation` (§3b), `content` (P7) or `ask` (raise with the designer or client before building).
**Status**: `To do`, `Done`, `Asked`, or `Won't do (reason, agreed with the user)`. `Asked` always says
what is asked, so a later chat can put the question to the user without the old conversation.
If P1b finds nothing, write *"P1b: no comments, notes, state frames or motion found"* in the plan,
so later chats know it was checked, not skipped.

**Show the notes table to the user before writing code**, with a line per reference link saying
whether it was opened. Building starts only after they confirm it is complete.

### P2 — Write the section inventory

| # | Figma section | Pattern name | Decision | Heading |
|---|---|---|---|---|
| 1 | Hero | `hero` | **Reuse** existing `hero` block | `h1` |
| 2 | About us | `image-with-content` | **New** block | `h2` |
| 3 | Our values | `cards-grid` | **New** block | `h2` |
| 4 | Testimonials (dark) | `image-with-content` | **Same as #2** + custom class `image-with-content-dark` | `h2` |
| — | Header / Footer | — | **Not a block.** Site-wide globals (`src/globals/Header.ts`, `Footer.ts`) and `layout.css`. If not built yet, build them **before the first section** (gate at the top). | — |

Decision rules (**first read `docs/build-kit/pages/BLOCKS.md`**: it lists every block built
*or planned* on any page, so a look-alike on another page counts even before its code exists;
compare the section's screenshot with the block's Figma reference node):
- **Reuse** when an existing block (in `src/blocks/` or planned in BLOCKS.md) has the same layout. Only content differs.
- **Custom class** when it is the same layout and only the styling differs (colours, spacing,
  borders, button style). See the note below. No field, no migration.
- **Variant** when the arrangement itself differs (image side, number of columns, element order).
  Add a `radio`/`select` field to the block; do not copy it.
- **Same as #n** when the layout appears twice on this page. Build it once.
- **New** only when no existing block fits.
- Only the first section (usually the hero) gets `h1`; all others `h2`.

> **Note: same layout, different look → always a custom class.** When a Figma section has the
> same layout as an existing block and differs only in colours, spacing, borders, radius, text
> colour, button style or similar styling, never add a field, a `theme` select or a new block. Use
> the **Custom CSS class** field every block already has (`src/fields/customClass.ts`):
>
> 1. Give each inner element the variant restyles a hook name with the pattern prefix
>    (`feature-panel-card`, `feature-panel-heading`). Hooks carry no styles, so the block's
>    default look does not change.
> 2. Write the variant in `css/layout.css` as `.<pattern>-<look> .<hook> { @apply … }`, with
>    Tailwind utilities and `@theme` tokens only. The file is unlayered, so it beats the
>    component's inline utilities **at every width**: restate each phone value the component
>    sets with `max-768:` (padding, gap, colour), or the phone frame comes out wrong.
> 3. Name classes by look, never by page: `feature-panel-light`, `feature-panel-tight`, not
>    `masai-mara-panel`. Keep colour and spacing in separate classes so each can be reused.
>    Never type Tailwind utilities into the field; only classes defined in CSS work there.
> 4. The CSS does nothing until the field holds the class: set it in the admin (and in the page's
>    seed script, if one exists), then publish. Record it in `docs/build-kit/pages/<slug>.md` (the
>    section's row and the P7 fill-in list).
>
> Worked example: Masai Mara section 7 is `featurePanel` with
> `feature-panel-light feature-panel-tight` (parchment panel, 12px gap), the default being the
> dark panel with 75px above.

### P2b — Responsive decisions (the widths Figma does not draw)

Figma usually draws two widths (1440 and 393); visitors use every width from 320 to 2560. For each
section, decide what happens at the widths without a frame, using §3c's ranges, and write it into
the plan's **Responsive decisions** table:

| # | Section | Wide (≥ 1440) | Laptop (1024–1439) | Tablet (768–1023) | Mobile (< 768) | Source |
|---|---|---|---|---|---|---|
| 1 | Hero | Photo full-bleed; text column keeps its Figma width | As desktop, heading steps down (`max-1440:`) | Text column full width | Figma mobile frame | Figma 1440 + 393; laptop/tablet: Assumption |
| 3 | Cards grid | 3 columns, full width | 3 columns, gap from 40 → 24 | 2 columns | 1 column (Figma) | Figma 1440 + 393; tablet: Assumption |

**Source** says where each decision comes from: a Figma frame, a designer note (`N3`), or
`Assumption`. Every `Assumption` is shown in P3 for approval and, where it changes the layout
(columns, order, hiding something), raised with the designer. A section with nothing to decide
still gets a row ("scales fluidly, no change").

**Desktop and mobile frames disagree: desktop wins on content and tokens.** The mobile frame is
often made later or by copying, so it carries old text and slightly-off values that are slips,
not decisions. Compare the two frames of every section in P1 and apply this split:

| Take from | What |
|---|---|
| **Desktop frame, always** | Text and its wording, images, links, which elements exist; colours, font families and weights, button styles, radius, borders, shadows. |
| **Mobile frame** | Layout: column count, order, stacking, alignment; spacing and padding; font sizes and line heights (the `max-768:` steps); image crop and aspect ratio; what a menu or slider turns into. |

- Example: desktop heading "Stay with us in Goa" in `#2F2A26`, mobile "Stay in Goa" in
  `#2F2A27` stacked above the photo at 40px. Build the desktop words and colour, in the mobile
  layout and size.
- A mobile-only value never becomes a token, a field or a second copy of the content (no
  `mobileHeading` field, no `max-768:text-[#2F2A27]`).
- Applies to differences that look deliberate too (a shorter mobile heading, a section or element
  missing on mobile): build desktop's, never decide silently that it was meant.
- List every difference in the plan under **Desktop / mobile differences** (section · what ·
  desktop · mobile · "desktop used") and show the list in P3. The user may overrule a row; then
  its Source is the user's answer with the date, and only that row follows mobile.
- One exception: an overlay on an image (GUIDE-BUILD §2b → "Overlays") may differ on mobile, because its
  strength depends on where the text sits over the photo. That is layout, so mobile's is built.

**No mobile frame** (Figma draws desktop only, for the page or for one section): the page is
still built for every width from 320 up. Never stop the build for it, and never skip mobile.
- Every Mobile cell is a decision of ours, with Source `Assumption`. Start from: one column in
  the desktop reading order, nothing hidden, the mobile heading sizes from `DESIGN-TOKENS.md`;
  side-by-side becomes stacked, a wide table or row of cards scrolls inside
  its own container.
- Say it first in P3, in one line: "Figma has no mobile design for <page / sections>: the mobile
  layout below is proposed, not designed." The user approves it or asks the designer for frames.
- The header menu and the hero are the hardest to guess: name them in that line so the user can
  ask the designer for just those two.
- With no frame to compare, Step 8b and QA check mobile against §3c's rules only, and the
  section's record says "393: no Figma frame, §3c ✓" so nobody reads it as a Figma match.

### P3 — Confirm before building (always, in page mode)

Show the inventory, the field list for each **new** block, **the Designer notes & behaviour table
(P1b), the Responsive decisions table and the Desktop / mobile differences list (P2b)**, then **wait for approval**. A wrong split costs
much more to fix after the migration exists, and a note or decision missed here is easily lost
later.

Save it as `Status: Draft (waiting for approval)` before you ask, so nothing is lost. Once approved, the line
becomes `Status: Planned`. The plan is **`docs/build-kit/pages/<slug>.md`**: the inventory table plus a `Status` column
(`To do` / `Built` / `Blocked (<date>): <the question>` while a section waits for the user's answer), each section's Figma node IDs (desktop + mobile + any other frame), the field
list per new block, the Step 0 results under `## Project facts`, the **Designer notes & behaviour** table and the **Responsive decisions**
table. A plan without both tables (or a "nothing found" line for P1b) is incomplete. Later chats
read this file instead of the old conversation (§0 rule 5). In the same step, update
`docs/build-kit/pages/INDEX.md` (the page's Plan link, status `Planned`) and `pages/BLOCKS.md`
(each **New** block as `Planned`, and this page added to **Used on** for every block it reuses,
restyles or extends). After P4, hand over. If the header and
footer are not built yet (Step 0, item 8): *"Plan saved. Next: Build
the header and footer: <header link>, <footer link>"*. Otherwise: *"Plan saved. Next: Build the sections from docs/build-kit/pages/<slug>.md"*.

### P4 — Shared styles first

Before any section: colours, fonts, font sizes, the heading ladder and button styles come from
`docs/build-kit/DESIGN-TOKENS.md` (made by [FIGMA-TOKENS.md](FIGMA-TOKENS.md), run once per Figma file). Here,
only add what that file lacks: container X-padding, plus any value this page uses that the scan
didn't have. Put it in `@theme`, `base.css` (`.content` text styles, containers) and
`component.css` (`.btn-*`) **once**, and add it to `docs/build-kit/DESIGN-TOKENS.md`. Then every section
uses them.

**Wide screens: no page-width cap.** Never wrap a section, the header, the menu or the footer
(or the `.container-fluid*` classes) in a `max-w-<Figma width>` (e.g. `max-w-1440`). Content runs
the full screen width with Figma's side padding, at every width. Only an element Figma itself draws
narrower than its frame (a 721px text column, a 1160px link row) gets its own `max-w-*`.

<!-- kit:added -->
---

<!-- /kit:added -->
## Step 0 — Orient yourself in this clone (2 minutes, once per session; in page mode, before P1)

Each client boilerplate is near-identical, but confirm before writing code:

1. **Section folder:** `ls src/components/*/sections` → use the existing one
   (e.g. `src/components/elewana/sections/`). If none exists, create `src/components/<client>/sections/`.
2. **Theme file:** open `src/app/(frontend)/styles.css`. Find the `@theme {}` that holds the
   breakpoints, colours and `--spacing: 1px`. (On some clones it is imported from
   `css/styles.css`.) That is "style.css" in the CSS rules below.
3. **CSS files:** find `base.css`, `component.css`, `layout.css`, `utilities.css` next to it.
4. **Containers:** `grep -n "container-fluid" <css folder>/*.css` → note the existing px steps.
5. **Text utility:** check whether the theme defines `@utility text-*` (integer px sizes such as
   `text-16`). If not, every size needs a `--text-*` token in `@theme`.
6. **Biome:** check `biome.json` → `files.includes`. If the section folder and CSS folder are
   excluded (`!src/components/<client>`), your attribute-per-line layout is kept as written.
   If not, Biome reformats JSX on commit. Do not fight it, and do not edit `biome.json`.
7. **Existing patterns:** `ls src/blocks` and `docs/build-kit/pages/BLOCKS.md` (planned blocks too) — reuse an existing block if the Figma section is the same
   layout pattern. Styling-only differences are a custom class (P2 note); a different arrangement
   is a `select` field on the existing block. Neither is a new block.
8. **Header and footer:** `ls src/globals` → are there `Header.ts` and `Footer.ts`, and do the
   site's header and footer components render this client's Figma design? The starter's plain
   `SiteFooter` and a missing header both count as **not built**. If not built, stop: the
   header-and-footer gate at the top applies, and no section starts until they are done.
9. **Lenis smooth scroll:** the user decides this once, during setup. Read the answer in
   `docs/build-kit/DESIGN-TOKENS.md` → "Project choices", and don't ask again.
   - **Yes:** if `grep -n '"lenis"' package.json` finds nothing, run `pnpm add lenis` (exact pin via
     `.npmrc`) before the site's first section is built (with the commands: once its plan is approved),
     and commit `package.json` + `pnpm-lock.yaml` with the section.
   - **No:** carry on without it.
   - **No answer there** (a project set up before setup asked this): `lenis` already in `package.json`
     counts as yes. Otherwise **ask the user**. Write the answer there either way. Never install it
     without a yes.

   Lenis is browser-only, so it does not count toward the Worker bundle. Wire it in a client component
   and leave native scrolling under `prefers-reduced-motion: reduce`. Installing it changes nothing by
   itself: on a yes, the plan gets a notes row for it in `pages/header-footer.md` (Phase `animation`,
   applies to the whole site), unless `SmoothScroll` is already in the front-end layout. §3b builds it,
   right after the header and footer are built and before the site's first section, not after the sections.
10. **Section base:** `ls src/blocks/pageBlocks.ts src/components/blocks/RenderBlocks.tsx`. A fresh
   starter has neither: write "Section base: missing" in the project facts. The first section's build
   makes it (Step 0b).

---

