---
name: fix-animation
description: Build or fix an animation so it moves exactly like the designer's reference video and/or reference website, rebuilt in the project's own animation library whatever library the reference uses (GSAP, Webflow, CSS, Framer, anime.js…). Usage `/flux:fix-animation <page>` (every animation row of the page still To do), `/flux:fix-animation <page> <row or section>` (e.g. `/flux:fix-animation home N12`, `/flux:fix-animation home events`), or `/flux:fix-animation <page> <section> <reference URL or video> [what to change]`. Measures the reference with `pnpm motion:probe`, reads its real values, rebuilds it, measures ours, compares and repeats until it matches, then has the qa-motion-checker agent confirm. Use when an animation is missing, looks wrong, or must match a reference.
---

# /flux:fix-animation

> **Kit paths:** the shared guides are in `${CLAUDE_PLUGIN_ROOT}/guide/` (`COMPONENT-GUIDE.md`,
> `FIGMA-TOKENS.md`, `CONTENT-MODEL.md`, `FORMS.md`): wherever this command names one, read it
> there. This client's own files are in `docs/build-guide/` (`DESIGN-TOKENS.md`,
> `RULES-ADJUSTMENTS.md`, `pages/`, `ref-videos/`). If `CLAUDE.md` has no
> `## Starter build conventions` section, the project is not set up: tell the user to run
> `/flux:setup-project` first, and stop.

Reference in → same motion out, in **our** code, proven with numbers. Follows COMPONENT-GUIDE §3b
(the house way to build each kind of motion) and P1b → "Open every link" (videos and sites). This
skill adds the measuring, the translation between libraries, and the proof.

**Never ask about a library difference.** The reference may use GSAP, Webflow Interactions, CSS,
Framer, anime.js, jQuery or anything else; we rebuild the same motion in the library this project
already uses. Never install the reference's library and never copy its code: read its **values**
(timings, curves, distances, trigger points) and write our own code with them.

## 0. Find the work

1. Match the page in `docs/build-guide/pages/INDEX.md`, read its plan file, and take the notes rows
   with Phase `animation` (or the row / section the user named; a section with several rows takes
   them all). Rows already `Done` are redone only when the user names them.
2. For each row collect: the trigger, the element (node, section, pattern class), the designer's
   words, and **every reference** in the References column, plus any URL or video in the
   arguments (add those to the row first, in full).
3. Find the code through `docs/build-guide/pages/BLOCKS.md` (the block's files) and the plan.
4. **Our library:** read `package.json`. This template uses `motion` (`motion/react`, with
   `LazyMotion` + `m`) for JS motion, plain CSS for hover / state / loops, and `lenis` for smooth
   scroll. If a clone uses something else, that is the target instead; the table in step 2 reads
   both ways.

Get ready, fixing it yourself: start `pnpm dev` in the background if `http://localhost:3000` does
not answer; run `pnpm exec playwright install chromium` once if Playwright says the browser is
missing; ffmpeg is needed for the frame strips (`brew install ffmpeg`).

## 1. Measure the reference (per row)

**a. Video** (if the row has one): it says *which* animation and *in what order*. Download it and
read it frame by frame as P1b → "Open every link" says (contact sheet, then the transition at full
frame rate). Note what moves, which way, in what sequence, and roughly how long.

**b. Website**: it gives the *exact* values.
- Find the element: open the site (Claude in Chrome, or `pnpm motion:probe` itself), and use the
  video to pick the right one when the site has several. Find a selector for it, or for the block
  that holds it (the probe watches everything inside, up to 60 elements). A hover that is set on a
  whole card needs the card as the selector, not the link inside it.
- Measure it at the Figma desktop width:

  ```
  pnpm motion:probe <reference URL> --selector "<css>" --trigger <load|hover|click|scroll|scrub> [--leave] --width 1440 --name ref-<page>-<row>
  ```

  `hover` + `--leave` for hovers (measures both ways), `scroll` for reveals as it comes into view,
  `scrub` for motion tied to the scroll position (parallax, rotating cards, progress), `load` for
  loaders and intro motion, `click` for toggles. Run it again at the phone width when the motion
  differs there.
- **Read `report.md`.** "Measured motion" is what the browser drew, frame by frame: from → to,
  start, length, curve, overshoot, staggers, loop speed, scroll start/end points, and a Motion
  starting point for each. "What the page says about itself" is the site's own values: CSS
  transitions and keyframes, GSAP tweens and ScrollTriggers, Lenis options, the libraries it
  loads. Open `strip.png` to see the frames.
- **Which value wins:** the site's declared values (CSS `transition`/`@keyframes`, GSAP `vars`)
  are exact, so use them; measured values fill in what the page does not declare (JS-driven
  motion, bundled GSAP, Webflow, springs). If the two disagree by more than one frame, the
  measured one is what visitors see: use it and say so in the row.
- When a value is still unclear (a bundled timeline, a custom ease), read the site's script: the
  report lists the script URLs. Download the one that mentions the element's class into the
  scratchpad and search it for the class name, `ScrollTrigger`, `ease`, `duration`. Read it only
  for the numbers.
- **The site blocks the tool** (bot check, 403, cookie wall the tool cannot close): try
  `--headed`, then `--dismiss "<css of the banner's close button>"`. If it is still blocked, measure
  in Claude in Chrome: `pnpm motion:probe --snippet` prints a script; paste it with
  `javascript_tool`, then `__mp.watch('<css>', 0)`, `__mp.start()`, trigger it with the computer
  tool, `JSON.stringify(__mp.stop())`; save the text as `.visual/motion/ref-<page>-<row>/probe.json`
  and run `pnpm motion:probe --analyze` on it.
- No website, only a video: take the timing from the frames (at 60 fps one frame is 16.7ms) and
  the curve from how the distance changes frame by frame; write `from video` in the row.

**c. Write the motion spec into the row** (References column), before building: for each moving
part, the trigger, property, from → to, delay, length, curve (cubic-bezier numbers and name),
stagger, loop speed, or scroll start/end, and where each number came from (declared, measured,
video). Then apply the designer's words on top ("much more subtle" → smaller distance, "half the
speed" → double the length) and write the result as **target values**. These are intended
differences: the comparison in step 4 will flag them, and that is expected.

If two references disagree on *what* should happen (not just timing), COMPONENT-GUIDE P1b →
"Conflicting references" applies: stop and ask about that row, carry on with the others.

## 2. Translate to our library

The reference's library does not matter; the motion spec from step 1 is the source. Use these
equivalents (left = what the reference has, right = what we write). They read both ways when a
clone's target library is the other one.

| Reference | Ours |
|---|---|
| CSS `transition` / `@keyframes` on hover, focus, open/closed, loops | Keep it CSS in the component, same values: Tailwind arbitrary values (`duration-[735ms] ease-[cubic-bezier(.625,.05,0,1)] delay-300`) or `@keyframes` in the block's CSS. CSS beats JS here (Rules B). |
| GSAP `duration: 0.8, delay: 0.2` (seconds) | Motion `transition={{ duration: 0.8, delay: 0.2 }}` (seconds). Same numbers. |
| GSAP `ease: "power3.out"` (any named ease) | `ease: [0.165, 0.84, 0.44, 1]`. Take the array from the probe report's easing column or its named-curve table. `elastic`, `bounce` and overshooting curves become `type: "spring"` (tune `bounce` and `visualDuration` until the overshoot matches). |
| GSAP default ease (none given) | `power1.out` = `[0.25, 0.46, 0.45, 0.94]`, unless the report shows `gsap.defaults` changed it. |
| `gsap.from(el, {...})` / `.to()` / `.fromTo()` | `initial` = from values, `animate` / `whileInView` / `whileHover` = to values. |
| `x`, `y`, `xPercent`, `yPercent`, `rotation`, `scale`, `autoAlpha` | `x`, `y`, `x: "-50%"`, `rotate`, `scale`, `opacity` (plus `visibility` for autoAlpha's hidden end). |
| `stagger: 0.1` | Parent variant `transition: { staggerChildren: 0.1, delayChildren: … }`, or `delay: stagger(0.1)` with `animate()`. |
| Timeline (one thing after another) | Variants with delays worked out from the timeline, or `useAnimate` with a sequence. Keep the exact gaps the report measured. |
| `repeat: -1, yoyo: true` | `repeat: Infinity, repeatType: "reverse"`. An endless strip stays a CSS marquee (§3b). |
| ScrollTrigger `start: "top 80%"`, toggles once | `whileInView` + `viewport={{ once: true, margin: "0px 0px -20% 0px" }}` ("top 80%" = the element's top reaches 80% down the screen). Check the start point with the probe's `top at …`. |
| ScrollTrigger `scrub: true` (motion tied to scroll) | `useScroll({ target, offset })` + `useTransform`. The probe's scrub report gives the offset pairs directly (`"0 1"` = element top at the bottom of the screen). Several straight parts = several `useTransform` stops. |
| `scrub: 1` (smoothed) | The same, through `useSpring(progress, { stiffness, damping })` tuned until the lag matches. |
| `pin: true` | CSS `position: sticky` inside a taller wrapper, with `useScroll` on the wrapper for progress. |
| SplitText / SplitType / Splitting (letters, words, lines) | Split into `<span>`s in the server component (`aria-label` with the full text on the parent, spans `aria-hidden`), animate the spans with a stagger. |
| Webflow Interactions, Framer, AOS, anime.js, jQuery, a canvas you cannot read | Use the measured values (the probe's "Motion code" column is the starting point). |
| Lenis / Locomotive smooth scroll settings | Only adjust options on our one `SmoothScroll` (Lenis). Never a second scroll library. |
| The reference animates `width`, `height`, `top`/`left`, or `clip-path` | Same look with `transform`/`opacity` (Rules B 18): Motion's `layout` for size and position changes, `scaleX`/`scaleY` with the right `transform-origin` for wipes and lines. If that cannot look the same, keep the property and write why in the row. |
| Anything heavier (WebGL, custom cursor, page transitions) | Build it with what we have (Motion + CSS). If it truly cannot be done without a new package, follow docs/UPGRADING.md to add one and say so in the report. Do not stop to ask. |

## 3. Build it the house way

COMPONENT-GUIDE §3b → A3 for each kind (reveal component, loader rules, marquee, header on scroll,
hover states), and always: `transform` and `opacity` only; under `prefers-reduced-motion: reduce`
content shows at once and does not move; the LCP element (hero heading/image) is never wrapped in
a reveal; `'use client'` only on the smallest wrapper, never a whole section; extend the existing
reveal component with props rather than writing a new one. A shared block that other pages use
(`BLOCKS.md` → Used on) must still work for them: add an option rather than changing the default
when only this page should move differently.

## 4. Measure ours and compare (repeat until it matches)

```
pnpm motion:probe /<page path> --selector "<our css>" --trigger <same> [--leave] --width 1440 --name ours-<page>-<row>
pnpm motion:probe --compare .visual/motion/ref-<page>-<row> .visual/motion/ours-<page>-<row>
```

Same trigger, same width, the matching element. Read the compare output and open `compare.png`
(reference above, ours below). For every `✗`: if it is one of the intended differences from step
1c, write "intended: <the note>" next to it; otherwise fix the code and run both commands again.
Stop when only intended differences are left, or after **5 rounds** (then write what is still
different and why in the row).

Then the reduced-motion check: the same probe with `--reduced` must report nothing moving (an
instant state change for toggles is fine).

Then `pnpm lint` and `pnpm test:int` (the discipline gate), and the section's Step 8b screenshots
(`visual:shoot` with and without `--motion`): the settled end state must still match Figma.

## 5. Fresh eyes

Start the **`flux:qa-motion-checker`** agent with, for each row: the reference URL, selector, trigger and
width (or the `ref-…` probe folder), our page path and selector, the target values, and the
intended differences. It measures both again itself and reports. Fix every finding that is not
intended and re-check those rows (once more at most). Never mark a row checked that the agent did
not check.

## 6. Record and report

- The row: Status `Done (<date>, <file that does it>)` with one line of proof ("ours vs reference:
  start 300 vs 300ms, 735 vs 735ms, curve within 3%; distance 25% of the reference as the note
  asks"), or `Asked` / `Won't do` with the reason.
- References column: keep the full URLs and add the measured values (the numbers themselves: the
  probe folders are deleted below).
- `BLOCKS.md`: any new option on a block (e.g. a reveal `distance` prop).
- Tell the user in plain words, a few lines: what moves now, how closely it matches (numbers), any
  intended difference, anything left for a person. The user judges the *feel* in the browser:
  name the page and where to look.
- **Clean up.** Once a row is recorded, delete its probe folders (`.visual/motion/ref-<page>-<row>`,
  `ours-…`, `check-…`) and any scripts or downloads you made in the scratchpad for it. Keep a
  row's folders only while it is not finished (`Asked`, or stopped after 5 rounds), and say so.
