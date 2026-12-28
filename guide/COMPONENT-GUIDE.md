# Component Guide — Figma → Payload block → Next.js section

<!-- kit:added -->
> **This guide is in parts, one for each job** (since kit 1.14.0), so that each agent reads only what its
> job needs. Every rule is in exactly one file, word for word as before. Read this file and the file for
> your job. Open another file only for a part that is named, and read only that part.
>
> | File | Parts | Who reads it |
> |---|---|---|
> | `COMPONENT-GUIDE.md` (this file) | The two gates, §0, §3c, Rules C | Everyone who plans, builds or fixes |
> | `GUIDE-PLAN.md` | §3 P1, P1b, P2, P2b, P3, P4; Step 0 | The plan agent |
> | `GUIDE-BUILD.md` | §2, §2b, P5, Step 0b to Step 8b, Rules A, B and D | The build agent; the QA agent and the checkers for the rules they check |
> | `GUIDE-ANIMATION.md` | §3b (A1 to A4) | The animation agent, the motion checker |
> | `GUIDE-FINISH-QA.md` | §3 P6, P7, P8 | The build agent when it finishes a page, the QA agent |
> | `GUIDE-BY-HAND.md` | §1, Rules E (prompt templates) | People who work without the commands |
>
> "This guide", "above" and "below" mean all six files together. Where a page plan's files are (one
> overview, one small file for each section): `PLAN-FILES.md`.

<!-- /kit:added -->
The house rules for building a page section on a Flux client clone (Payload CMS + Next.js on
Cloudflare Workers). Every client clone shares this structure, so the same steps work on every
project. Written for Claude Code and for developers who are new to Payload.

**First priority: the built UI matches Figma exactly at Figma's widths and looks right at every
other screen width.** §0 says how, Step 8b proves it, §3c covers the widths Figma does not draw.

**Gate: tokens first.** Before Step 0, check the build gate in
**[FIGMA-TOKENS.md](FIGMA-TOKENS.md#the-gate-tokens-first-then-build)** (in this guide folder). The gate is open only
when `docs/build-kit/DESIGN-TOKENS.md` exists, all five boxes in its Checklist are ticked, and the Figma file
you were given is listed in its Sources. If the gate is closed, **do not start**: tell the user
what is missing, using the message in that section. FIGMA-TOKENS.md scans every Figma file for the
site once (colours, fonts, sizes, H1–H6, buttons) and writes the shared CSS. Every section build
below then reuses it.

**Gate: header and footer before sections.** Once the tokens gate is open, check whether this
clone's header and footer are built (Step 0, item 8). If either is missing, **build the header and
footer first** (with the commands: the plan agent plans them and the build agent builds them; by hand:
Rules E → "Header and footer"), and only then start on
sections. Every page is checked with them in place, and they fix the container widths, nav colours
and link styles the sections sit between. If the user shared only a section or a page, say so and
ask for the header and footer Figma links (a page frame usually contains them):

> The header and footer aren't built yet, so I haven't started on sections.
> Please share the header and footer Figma links (or confirm they're in this page frame) and say
> `Build the header and footer following COMPONENT-GUIDE.md`.

Skipping this is allowed only when the user explicitly says so; log it in
`docs/build-kit/RULES-ADJUSTMENTS.md` as an `RA-n` entry (see "Breaking a rule" under Rules C).

**Shortcut commands (no link needed):** `/flux:build-page <page>`, `/flux:build-section`, `/flux:fix-section` and `/flux:fix-animation`
find the Figma frames through the page map (`docs/build-kit/pages/INDEX.md`) and the block list
(`pages/BLOCKS.md`), work out from the plan file where to resume, and then follow this guide
exactly (Rules E → "Shortcut commands").

**How to use it:** paste a Figma link and say `Build this following COMPONENT-GUIDE.md`.
The link can be either of two things, and Claude must work out which before doing anything else:

| You shared… | How to tell | Mode |
|---|---|---|
| **One section** (a hero, a card grid, a CTA band) | The frame is a single horizontal band of the page | **Section mode:** Steps 0–8 |
| **A whole page** (Home, About, a landing page) | The frame contains several stacked bands, usually with a header and footer | **Page mode:** §3 first, then Steps 1–6 for each new section, then §3's finish steps |

When unsure, run `get_metadata` on the link: one band → section mode; several stacked child
frames → page mode.

> This guide adds rules. It never relaxes `CLAUDE.md`, `docs/BUILD-HANDBOOK.md` or a CI gate.
> Where your HTML/CSS rules and a boilerplate gate disagree, Rules C says which one wins and why.

---

## 0. Fidelity first: exactly like Figma, good at every width

**The first priority of every build:** the page looks exactly like the Figma frames at the widths
Figma draws, and looks designed (not broken or stretched) at every width in between and beyond.
Spend the Figma calls, screenshots and time this takes. A section is not **Built** until Claude
has proved the match (Step 8b) and checked every width (§3c).

**1. Read every frame Figma has, with a picture.**
- Per section: `get_design_context` **and** `get_screenshot` on the desktop frame, the mobile
  frame and every other frame that exists for it (1920, 1280, 1024, 768…), even when only the
  spacing differs. The screenshots are the reference for Step 8b, so keep their node IDs in the
  plan.
- Never run `get_design_context` on a whole page: it is too large and loses detail. P1 splits
  the page with `get_metadata`, then each section is fetched on its own node.
- Re-fetch a node whenever a value is unclear or was not noted. Never guess a value from memory.
- `get_comments` for the file in P1b. Every designer instruction is a requirement (P1b).

**2. Claude checks its own work against Figma (Step 8b).** For every section, Claude screenshots
the local site at each Figma width, puts it beside Figma's screenshot, lists every difference and
fixes it, and repeats until none are left. The user's check in the browser is a second look, not
the only one.

**3. Every width works (§3c).** Widths Figma does not draw follow §3c's rules. Anything §3c leaves
open (a 3-column grid on a tablet, wide screens) is decided in the plan (P2b), not improvised.

**4. Model.** Plan, build and verify on the strongest available model (Opus). Judging small
visual differences is where a weaker model slips. The kit's agents have their model set in their own file
(`agents/*.md`), whatever model the chat uses: Opus to plan, build, animate, fix and compare with Figma;
Sonnet for the motion and code checkers, which measure or check against written rules.

**5. The plan file is the record.** Long chats are summarised automatically, and summaries drop
details: a padding value, a designer note, an agreed decision. So every decision is written to
`docs/build-kit/pages/<slug>.md` as soon as it is made, and each phase reads from the file, not
from memory. Keep going in the same chat: there is no limit on how many phases or sections one
chat runs, and never tell the user to start a new chat.

**Who does what.** With the `/flux:` commands, the chat you type in is the **manager**: it talks to the user
and runs the agents, and does no phase itself (`skills/build-page/SKILL.md` → "The manager's rule"). Where
this guide says "ask" or "show the user", an agent reports it and the manager asks.

| Phase | What | Agent | Ends with |
|---|---|---|---|
| 1 | Design tokens ([FIGMA-TOKENS.md](FIGMA-TOKENS.md)), once per Figma file | Setup agent | Gate open |
| 2 | Page plan: P1–P3, **including P1b (designer notes, state frames, motion) and P2b (responsive decisions)** (+ P4 shared styles) | Plan agent | Inventory, notes table and responsive table approved and saved to `docs/build-kit/pages/<slug>.md` |
| 3 | Header and footer, **if not built yet: always before any section**. Planned and approved like a page | Plan agent, then two Build agents (the header and the footer at the same time, joined by a third) | Globals built, migrated, seeded locally (Step 7b) and verified (Step 8b) |
| 4 | Sections (P5), read from the inventory file | Build agent, a new one for each | Rows marked **Built** only after Step 8b passes, visible on the local site (Steps 7, 7b) |
| 5 | P6 migration check, P7 real-content list, P8 whole-page check | Build agent | Drift gate clean, list in the plan |
| 6 | Animation & behaviour (§3b): loader, smooth scroll, reveals, motion, every `animation` row in the plan's notes table. Every row of a section is done right after that section is built (phase 4), with or without a reference, and the header and footer's rows (menu, header on scroll, smooth scroll) right after those two are built; only the rows for the whole page wait until after the sections | Animation agent | Every notes row **Done**, **Asked** or **Won't do** |
| fix | Visual fixes (Figma node link or exact CSS in the prompt) | Build agent | Step 8b passes again for the section |

**6. Fix prompts carry the answer.** "Header bg is wrong" makes Claude go and search for it.
Paste the Figma node link and, where you have it, the exact CSS from Figma Dev Mode. That gives
the most precise fix.

---

## 3c. Between and beyond the frames (every screen width)

Figma draws a few widths; the site must look designed at all of them. Step 8b compares Figma's
widths pixel for pixel; every other width is checked against the rules below.

**Widths checked** (`pnpm visual:shoot <path> --all`): 320, 375, 393, 430, 768, 834, 1024, 1280,
1366, 1440, 1536, 1920, 2560.

**Breakpoints** come from `@theme` only: `max-1440:`, `max-1280:`, `max-1024:`, `max-768:`.
Tailwind's `max-N:` means *narrower than N*, so the Figma 1440 frame's values are the unprefixed
classes, a `max-1440:` step applies from 1439 down, and the 393 frame's values are `max-768:`. A
prefix that is not in `@theme` (e.g. `max-1199:`) generates no CSS and gives no error: add the
breakpoint to `@theme` first (Rules B 10).

| Range | Rules |
|---|---|
| **Wide (above the Figma desktop width: 1536, 1920, 2560)** | Section backgrounds, full-bleed photos and colour bands span the whole screen. Content spans the screen too, with Figma's side padding: no page-width cap (P4). Text never runs wider than in Figma, and font sizes do not grow past desktop. Full-bleed images use `object-cover` + the focal point: check the subject is not cropped at 2560 × 1440 or at short, wide viewports. |
| **Laptop (1024–1439: 1280, 1366)** | The desktop layout, fluid: columns keep their count and shrink. Where a 1440 value no longer fits (a large heading, a wide gap, big side padding), step it down with `max-1440:` / `max-1280:` towards the next Figma frame, and record the step in P2b. Nothing touches or overlaps that does not in Figma. |
| **Tablet (768–1023: 768, 834)** | The layout decided in P2b for this range (e.g. 3 columns → 2, side-by-side → stacked). Never leave a desktop layout squeezed into 768, and never show the 393 layout stretched to 1000. |
| **Mobile (320–767: 320, 375, 393, 430)** | The Figma mobile frame at 393. At 320 nothing overflows or clips: long words wrap (`break-words` on headings when a single word is wider than 320), buttons may go full width, and the side padding stays. If Figma has no mobile frame, the section's P2b decision replaces the frame (P2b → "No mobile frame"). |

**At every width:**
- No sideways scroll (`visual:shoot` reports it and fails).
- No text overflowing, clipped or hidden behind another element; no orphan buttons on their own row unless Figma has them.
- Images keep their aspect ratio and focal point; no stretched or letterboxed images.
- Tap targets at least 44 × 44px below 1024; the nav, menus and dropdowns work at every width.
- Layouts are content-driven (Rules B 7–8), so longer real content (P7) grows the section rather than overflowing it.

---

## Rules C — Where your rules meet the boilerplate (who wins)

| Your rule | Boilerplate constraint | Do this |
|---|---|---|
| Raw `<img>` with width/height/loading/decoding | CI fails any direct `next/image` and pages must use `SiteImage` (`tests/int/discipline.int.spec.ts`) | Use `SiteImage`. It outputs the same `<img>` attributes and handles CMS URLs and focal points. |
| `<link rel="preload">` / `<script defer>` in `<head>` | Next.js owns `<head>` | `SiteImage lcp`, `next/font`, `next/script`. |
| No inline styles | Focal point is applied by CSS `object-position` (no Sharp on Workers) | Allowed only inside `SiteImage`. |
| Attributes each on own line | Biome formats staged files on commit | Kept if the folder is excluded in `biome.json`; otherwise accept Biome's layout. |
| "style.css" `@theme` | Clone keeps it in `src/app/(frontend)/styles.css` (or an imported `css/styles.css`) | Edit that `@theme`. It is the build team's reskin area. |
| Breakpoint list | The clone may already have extra steps (e.g. `767`, `1023`) | Keep them; add, never rename. |
| Images in `/assets/images` | Editor-changeable images live in the Media collection (R2) | `/public/assets/` only for fixed design assets; content images are upload fields. |

### Breaking a rule: log it

When matching Figma needs a section to break any rule in this guide (Rules A–D, §0–§3: a custom
variant or CSS beyond `@theme`, a fixed `w-*`/`h-*`, a `[]` value, an inline style, a skipped step),
add an entry to `docs/build-kit/RULES-ADJUSTMENTS.md` in the same change. If the file doesn't
exist (a new client), create it first with this heading and table:

```markdown
# Rules adjustments

Every place this site departs from a rule in COMPONENT-GUIDE.md (Flux kit), with the reason.
One `RA-n` entry each; never delete an entry, mark it `Withdrawn` instead.

| # | Date | Rule | What this site does instead | Why | Where |
|---|---|---|---|---|---|
```

Number entries `RA-1`, `RA-2`… in order. Name the rule, what the site does instead, why (with the
Figma node), and the files. Mention new entries in the hand-over. Never delete one: mark it
`Withdrawn` with the date when the exception is removed.

---

