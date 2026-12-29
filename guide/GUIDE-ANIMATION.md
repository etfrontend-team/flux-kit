<!-- kit:added -->
# Component guide: animation and behaviour

> One part of the component guide (the list of parts is at the top of `COMPONENT-GUIDE.md`). Here: §3b (A1 to A4).
> Every rule is word for word as it was in the single guide; "this guide", "above" and "below" mean all the parts.

<!-- /kit:added -->
## 3b. Animation & behaviour phase (after each part; for the whole page, after the sections)

Section chats build structure and looks; motion is built here, by the animation agent. With
`/flux:build-page`, **every** animation row of a section is built right after that section, with or
without a reference video or website, so each section moves before the next one starts. The header and
footer's rows (the menu, the header on scroll, smooth scroll (Lenis)) are built as soon as both are
`Built`, before the site's first section. Only the rows for the whole page, which are in the plan's
overview (a loader, a fade every section gets), are built in one pass after the sections. This phase is **not optional**: it runs whenever the
plan's notes table has a row with Phase `animation`, or the page has a loader/state frame. Prompt:
Rules E → "Animations and behaviour".

**A1 — Work list.** Read `docs/build-kit/pages/<slug>.md`: every notes row with Phase `animation`
that is still `To do`. If the plan has no notes table, run P1b first and add it; do not
guess from memory.

**A2 — Read the motion from Figma, per row.** Load the
`figma:figma-implement-motion` skill, then `get_design_context` on the row's node and, when it
reports motion, `get_motion_context`. For loader and state frames, read every frame of the
sequence. Note right away: trigger (load, scroll into view, scroll position, hover, click, delay),
what moves (opacity, translate, scale, clip), duration, delay, easing, stagger, loop. **Then open
every URL in the row's References column** (P1b → "Open every link") and measure from it: a
designer's video or reference site outranks Figma's own motion data and any default. Only when a
row has no reference and Figma gives no timing, use 300–600ms ease-out and write `Assumption:` in
the row; a row with no reference of the designer's that could be opened is `Asked`, not an assumption
(P1b → "The designer's references come first": a website with a video that opens is built from the video).

**A3 — Build each kind the house way.**

| Kind | Build it with | Rules |
|---|---|---|
| Smooth scroll | The clone's smooth-scroll component (e.g. `src/components/site/SmoothScroll.tsx`, Lenis; Step 0 item 9). | One instance, mounted once in the front-end layout. Never a second scroll library. With no reference: Lenis's own defaults, touch screens keep their own scrolling. It stops while the menu is open, and the menu itself still scrolls (`data-lenis-prevent`). Not started under reduced motion. |
| Scroll reveal (fade/rise, staggered items) | The clone's reveal component (`FadeIn` / `TextReveal`, `motion` + `LazyMotion`). | Extend it with props (distance, delay, stagger) rather than writing a new one. |
| Page loader / preloader | A small client component in the front-end layout: an overlay **above** the server-rendered page. | Never gates rendering: the page and its LCP image load underneath. The overlay finishes on its own with CSS (stuck loaders are impossible, even with JS off), keeps the Figma timing but no longer than ~1.5s, shows once per session (`sessionStorage` in `try/catch`), is skipped under reduced motion, and is `aria-hidden`. Tell the client it delays what visitors see first. |
| Marquee / auto-scrolling strip | CSS `@keyframes` on `transform`, content duplicated once for a seamless loop. | Pauses on hover/focus; static under reduced motion. |
| Header on scroll (solid, shrink, hide/show) | One small client hook that sets a `data-*` attribute; CSS does the styling. | Passive scroll listener or IntersectionObserver; no layout shift. |
| Hover / press / open-close states | CSS transitions in the component (`group-hover`, `data-state`). | From the state frames; every button keeps its `.btn-*` hover (Rules B 12). Toggles were already made smooth in the section chat (Step 5); here, match their timing to Figma's motion. |
| Anything else (parallax, pinning, text splits, cursor, page transitions) | Motion (`useScroll` / `useTransform`, `layout`) + CSS (`position: sticky` for pinning), translated from the reference with the table in the kit's `agents/animation-agent.md` → step 2. | Never ask because the reference uses another library (GSAP, Webflow, Framer…), and never add its library: rebuild the motion in ours from its values. |

For every kind: animate `transform` and `opacity` only (Rules B 18); under
`prefers-reduced-motion: reduce`, content is shown at once and does not move; the LCP element
(hero heading/image) is never wrapped in a reveal; `'use client'` stays in the smallest wrapper,
never on a whole section.

**A4 — Verify and record.** `pnpm lint`, the code-rules test (Step 8), then `pnpm preview` (real caching).
Mark each row `Done` (with the file that does it), or `Asked` / `Won't do` with the reason.
Re-run Step 8b on the sections that gained motion: `visual:shoot` uses reduced motion by default,
which must show the same final layout as Figma; `--motion` shoots with the animations on, to
check the settled end state. Motion was added on top of verified layouts, so any difference now is
a motion bug. Screenshots do not check motion: for every row with a reference, measure ours and
the reference the same way and compare them (`pnpm motion:probe` on both, then
`pnpm motion:probe --compare <ref> <ours>`; `agents/animation-agent.md` in the kit → step 4), and write the comparison in
the row. The user judges the motion itself (timing, feel) in the browser. Then P8's "mark the
plan complete" applies.

---

