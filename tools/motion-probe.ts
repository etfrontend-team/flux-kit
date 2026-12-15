/**
 * motion:probe: measures an animation on any web page, the reference site or ours, the same way, so
 * the two can be compared with numbers (COMPONENT-GUIDE §3b, the /fix-animation command).
 *
 * It does not care which library made the motion (GSAP, Motion, CSS, Webflow, anime.js, jQuery…):
 * it watches what the browser actually draws on every frame and measures that. On top, it reads
 * what the page reveals about itself: running CSS / Web Animations (keyframes, duration, easing),
 * GSAP tweens and ScrollTriggers when GSAP is reachable, Lenis settings, animation libraries loaded.
 *
 *   pnpm motion:probe https://www.reschio.com/offers --selector ".offer-card" --trigger hover --leave
 *   pnpm motion:probe / --selector ".event-card" --trigger hover --leave        # ours (localhost:3000)
 *   pnpm motion:probe https://example.com --selector ".card" --trigger scrub    # scroll-linked
 *   pnpm motion:probe --compare .visual/motion/<reference> .visual/motion/<ours>
 *   pnpm motion:probe --snippet       # the in-page probe, for Claude in Chrome when a site blocks this tool
 *   pnpm motion:probe --analyze trace.json                                      # a trace saved from Chrome
 *
 * Triggers: load (from navigation), hover, click, scroll (scrolled into view like a visitor, with the
 * mouse wheel), scrub (scroll-linked: steps the wheel and measures at each scroll position).
 *
 * Writes to .visual/motion/<name>/ (git-ignored):
 *   report.md      what moved, from → to, start, length, easing as a cubic-bezier (with the nearest
 *                  named curve: power3.out, easeOutQuart…), overshoot, staggers, loop speeds, and the
 *                  Motion (motion/react) values to build it with; then what the page said about itself
 *   analysis.json  the same, for --compare
 *   probe.json     the raw frame-by-frame trace
 *   strip.png      8 frames across the animation (needs ffmpeg)
 *
 * --compare pairs the reference's motions with ours and prints every difference in start, length,
 * easing, amount, overshoot and speed, with a verdict; it writes compare.md and compare.png (the two
 * strips one above the other) into the second folder. Exit code 1 when something must be fixed.
 *
 * Needs Playwright's Chromium (`pnpm exec playwright install chromium`), ffmpeg for the strips, and
 * for our pages the site running (`pnpm dev`, or `pnpm preview` with --base http://localhost:8787).
 *
 * MASTER COPY: docs/build-guide/tools/motion-probe.ts. install.sh copies it to scripts/; edit the
 * master and re-run the installer, or the change is lost and never reaches other projects.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'

import { type BrowserContext, chromium, type Page } from '@playwright/test'

const HELP = `
pnpm motion:probe <url or path> --selector <css> [options]
pnpm motion:probe --compare <reference folder> <our folder>
pnpm motion:probe --analyze <trace.json>
pnpm motion:probe --snippet

  <url or path>       a full URL (reference site) or a path on our site, e.g. / or /stay
  --selector <css>    the element that animates, or the block that holds it (required)
  --nth <n>           which match of --selector, counting from 1 (default 1)
  --trigger <t>       load | hover | click | scroll | scrub (default scroll)
  --leave             hover: also move the mouse away and measure the way back
  --shallow           watch only the element itself (default: it and up to --max elements inside it)
  --max <n>           elements inside the selector to watch (default 60)
  --width <px>        window width (default 1440); --height <px> (default 900)
  --duration <ms>     how long to record after the trigger (default 2500)
  --wait <ms>         settle time after the page loads, for preloaders (default 1500)
  --step <px>         scrub: wheel distance per step (default 60)
  --reduced           record with prefers-reduced-motion: reduce (ours must not move)
  --headed            show the browser (some sites block hidden browsers)
  --dismiss <css>     click this first (a cookie banner the tool does not close by itself)
  --no-frames         skip the screen frames and strip
  --name <name>       output folder name (default: site-selector-trigger)
  --base <url>        our site (default http://localhost:3000)
  --out <dir>         output folder (default .visual/motion)
`

const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    selector: { type: 'string' },
    nth: { type: 'string', default: '1' },
    trigger: { type: 'string', default: 'scroll' },
    leave: { type: 'boolean', default: false },
    shallow: { type: 'boolean', default: false },
    max: { type: 'string', default: '60' },
    width: { type: 'string', default: '1440' },
    height: { type: 'string', default: '900' },
    duration: { type: 'string', default: '2500' },
    wait: { type: 'string', default: '1500' },
    step: { type: 'string', default: '60' },
    reduced: { type: 'boolean', default: false },
    headed: { type: 'boolean', default: false },
    dismiss: { type: 'string' },
    'no-frames': { type: 'boolean', default: false },
    name: { type: 'string' },
    base: { type: 'string', default: process.env.VISUAL_BASE_URL ?? 'http://localhost:3000' },
    out: { type: 'string', default: '.visual/motion' },
    compare: { type: 'boolean', default: false },
    analyze: { type: 'string' },
    snippet: { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
  },
})

function fail(message: string): never {
  console.error(`✗ ${message}`)
  process.exit(1)
}

// ---------------------------------------------------------------------------------------------
// The in-page probe. A plain string (not a function), so it runs the same in Playwright and when
// pasted into Claude in Chrome, and tsx's compiled helpers never reach the page.
// Keep it free of backticks and dollar-brace.

const PROBE = String.raw`
(function () {
  if (window.__mp) return;
  const R2 = (n) => Math.round(n * 100) / 100;
  const R4 = (n) => Math.round(n * 10000) / 10000;
  const nums = (s) => (String(s).match(/-?\d*\.?\d+(?:e-?\d+)?/gi) || []).map(Number);
  let targets = [], root = null, frames = [], anims = [], tweens = [], marks = {};
  let running = false, trigger = null, triggerRect = null, frameNo = 0;
  let seen = new WeakSet(), seenTw = new WeakSet();

  const describe = (el) => {
    if (!el || !el.tagName) return String(el);
    const c = Array.prototype.slice.call(el.classList || [], 0, 3).join('.');
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (c ? '.' + c : '');
  };
  const rgba = (s) => { const n = nums(s); if (n.length === 3) n.push(1); return n.length === 4 ? n : null; };
  const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: R2(r.left), y: R2(r.top), w: R2(r.width), h: R2(r.height) }; };

  // Everything that can visibly animate, as numbers. Transforms are decomposed so a library that
  // writes matrix(), translate3d() or the separate translate/scale/rotate properties reads the same.
  function read(tg) {
    const cs = getComputedStyle(tg.el, tg.pseudo);
    const o = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 };
    const t = cs.transform;
    if (t && t !== 'none') {
      try {
        // Near-zero entries are GPU hacks such as rotate(0.001deg); left in, they turn scaleX(0) into a fake 90° turn.
        const z = (n) => (Math.abs(n) < 5e-4 ? 0 : n);
        const d0 = new DOMMatrixReadOnly(t);
        const m = { a: z(d0.a), b: z(d0.b), c: z(d0.c), d: z(d0.d), e: d0.e, f: d0.f };
        const sx = Math.hypot(m.a, m.b);
        o.x = m.e; o.y = m.f;
        if (sx > 1e-6) { o.scaleX = sx; o.scaleY = (m.a * m.d - m.b * m.c) / sx; o.rotate = Math.atan2(m.b, m.a) * 180 / Math.PI; }
        else { o.scaleX = 0; o.scaleY = Math.hypot(m.c, m.d); o.rotate = Math.hypot(m.c, m.d) > 1e-6 ? Math.atan2(-m.c, m.d) * 180 / Math.PI : 0; }
      } catch (e) {}
    }
    const tr = cs.translate;
    if (tr && tr !== 'none') { const a = nums(tr); o.x += a[0] || 0; o.y += a[1] || 0; }
    const sc = cs.scale;
    if (sc && sc !== 'none') {
      const b = nums(sc), pct = sc.indexOf('%') > -1 ? 100 : 1;
      const bx = b[0] !== undefined ? b[0] / pct : 1;
      o.scaleX *= bx; o.scaleY *= (b[1] !== undefined ? b[1] / pct : bx);
    }
    const ro = cs.rotate;
    if (ro && ro !== 'none') {
      const r = nums(ro); let deg = r[r.length - 1] || 0;
      if (ro.indexOf('turn') > -1) deg *= 360; else if (ro.indexOf('rad') > -1) deg *= 180 / Math.PI;
      o.rotate += deg;
    }
    o.x = R2(o.x); o.y = R2(o.y); o.scaleX = R4(o.scaleX); o.scaleY = R4(o.scaleY); o.rotate = R2(o.rotate);
    o.opacity = Math.round(parseFloat(cs.opacity) * 1000) / 1000;
    if (!tg.pseudo && tg.el.offsetWidth !== undefined) { o.width = tg.el.offsetWidth; o.height = tg.el.offsetHeight; }
    else { const w = parseFloat(cs.width), h = parseFloat(cs.height); if (!isNaN(w)) o.width = R2(w); if (!isNaN(h)) o.height = R2(h); }
    const bl = /blur\(([\d.]+)px\)/.exec(cs.filter); o.blur = bl ? +bl[1] : 0;
    const cp = cs.clipPath; if (cp && cp !== 'none') nums(cp).forEach((n, i) => { o['clip.' + i] = R2(n); });
    const col = rgba(cs.color); if (col) ['r', 'g', 'b', 'a'].forEach((k, i) => { o['color.' + k] = R2(col[i]); });
    const bg = rgba(cs.backgroundColor); if (bg) ['r', 'g', 'b', 'a'].forEach((k, i) => { o['bg.' + k] = R2(bg[i]); });
    return o;
  }

  function watch(selector, nth, deep, max) {
    root = document.querySelectorAll(selector)[nth || 0] || null;
    targets = [];
    if (!root) return 0;
    const els = [root];
    if (deep !== false) {
      const all = root.querySelectorAll('*');
      for (let i = 0; i < all.length && els.length < (max || 60); i++) {
        const el = all[i];
        if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
        if (/^(script|style|template|source|br|wbr|noscript)$/i.test(el.tagName)) continue;
        els.push(el);
      }
    }
    els.forEach((el, i) => {
      let parent = -1;
      for (let j = i - 1; j >= 0; j--) if (els[j].contains(el)) { parent = targets.findIndex((t) => t.el === els[j] && !t.pseudo); break; }
      const label = i + ':' + describe(el);
      targets.push({ el, pseudo: null, label, parent });
      const idx = targets.length - 1;
      ['::before', '::after'].forEach((p) => {
        const c = getComputedStyle(el, p).content;
        if (c && c !== 'none' && c !== 'normal') targets.push({ el, pseudo: p, label: label + p, parent: idx });
      });
    });
    return targets.length;
  }

  const plain = (v, depth) => {
    depth = depth || 0;
    if (v === null || v === undefined) return v;
    if (typeof v === 'function') return '[function]';
    if (typeof v === 'number') return isFinite(v) ? v : String(v);
    if (typeof v !== 'object') return v;
    if (typeof Element !== 'undefined' && v instanceof Element) return describe(v);
    if (depth > 2) return '[object]';
    if (Array.isArray(v)) return v.slice(0, 20).map((x) => plain(x, depth + 1));
    const o = {};
    Object.keys(v).slice(0, 40).forEach((k) => { if (k.charAt(0) !== '_') o[k] = plain(v[k], depth + 1); });
    return o;
  };
  const labelOf = (el, pseudo) => {
    for (const t of targets) if (t.el === el && (t.pseudo || null) === (pseudo || null)) return t.label;
    return null;
  };
  const relates = (x) => typeof Element !== 'undefined' && x instanceof Element && root && (root.contains(x) || x.contains(root));

  function captureAnims(now) {
    if (!document.getAnimations) return;
    for (const a of document.getAnimations()) {
      if (seen.has(a)) continue;
      seen.add(a);
      const e = a.effect;
      if (!e || !e.target) continue;
      const label = labelOf(e.target, e.pseudoElement);
      if (!label) continue;
      const tm = e.getTiming();
      anims.push({
        t: now, label, kind: a.constructor.name, name: a.animationName || a.transitionProperty || a.id || '',
        duration: tm.duration, delay: tm.delay, easing: tm.easing,
        iterations: isFinite(tm.iterations) ? tm.iterations : 'infinite', direction: tm.direction, fill: tm.fill,
        keyframes: plain(e.getKeyframes().map((k) => {
          const o = {};
          Object.keys(k).forEach((kk) => { if (kk !== 'computedOffset' && k[kk] !== null && k[kk] !== undefined) o[kk] = k[kk]; });
          return o;
        })),
      });
    }
  }

  const stInfo = (st) => st ? {
    trigger: describe(st.trigger), start: st.vars && plain(st.vars.start), end: st.vars && plain(st.vars.end),
    startPx: R2(st.start), endPx: R2(st.end), scrub: st.vars && plain(st.vars.scrub), pin: !!(st.vars && st.vars.pin),
    toggleActions: st.vars && st.vars.toggleActions, once: st.vars && st.vars.once,
  } : null;

  function captureGsap(now) {
    const g = window.gsap;
    if (!g || !g.globalTimeline || !root) return;
    for (const tw of g.globalTimeline.getChildren(true, true, false)) {
      if (seenTw.has(tw)) continue;
      const tg = tw.targets ? tw.targets() : [];
      if (!tg.some(relates)) continue;
      seenTw.add(tw);
      const ease = tw.vars.ease;
      tweens.push({
        t: now, targets: tg.slice(0, 6).map((x) => labelOf(x) || describe(x)),
        duration: tw.duration(), delay: tw.delay(),
        ease: ease ? (typeof ease === 'function' ? '[custom function]' : String(ease)) : 'default (power1.out unless gsap.defaults changed it)',
        repeat: tw.repeat(), yoyo: tw.yoyo(), stagger: plain(tw.vars.stagger), vars: plain(tw.vars),
        scrollTrigger: stInfo(tw.scrollTrigger || (tw.parent && tw.parent.scrollTrigger)),
      });
    }
  }

  function info() {
    const w = window, d = document, h = d.documentElement, libs = [];
    const has = (name, test) => { try { if (test()) libs.push(name); } catch (e) {} };
    has('gsap ' + ((w.gsap && w.gsap.version) || ''), () => w.gsap);
    has('ScrollTrigger', () => w.ScrollTrigger);
    has('SplitText / SplitType / Splitting', () => w.SplitText || w.SplitType || w.Splitting);
    has('Lenis', () => w.Lenis || w.lenis || h.classList.contains('lenis'));
    has('Locomotive Scroll', () => d.querySelector('[data-scroll-container]') || h.classList.contains('has-scroll-smooth'));
    has('anime.js', () => w.anime);
    has('AOS', () => w.AOS || d.querySelector('[data-aos]'));
    has('Webflow Interactions', () => w.Webflow && d.querySelector('[data-w-id]'));
    has('Framer', () => d.querySelector('[data-framer-name],[data-framer-component-type]'));
    has('Swiper', () => w.Swiper || d.querySelector('.swiper'));
    has('Barba / Swup', () => w.barba || w.swup);
    has('Lottie', () => w.lottie || w.bodymovin || d.querySelector('lottie-player,dotlottie-player'));
    has('three.js', () => w.THREE);
    has('jQuery', () => w.jQuery);
    const scripts = Array.prototype.map.call(d.scripts, (s) => s.src).filter(Boolean).slice(0, 60);
    const scrollTriggers = w.ScrollTrigger && w.ScrollTrigger.getAll
      ? w.ScrollTrigger.getAll().filter((s) => relates(s.trigger) || relates(s.pin)).map(stInfo) : [];
    const restStyles = targets.map((t) => {
      const cs = getComputedStyle(t.el, t.pseudo), o = { label: t.label };
      if (cs.transitionDuration && cs.transitionDuration.split(',').some((x) => parseFloat(x) > 0)) o.transition = cs.transition;
      if (cs.animationName && cs.animationName !== 'none') o.animation = cs.animation;
      if (!t.pseudo && t.el.getAttributeNames) {
        const da = t.el.getAttributeNames().filter((n) => /^data-(aos|scroll|w-id|anim|motion|gsap|splitting|framer|reveal)/.test(n));
        if (da.length) o.attrs = da.map((n) => n + '="' + t.el.getAttribute(n) + '"');
      }
      return o;
    }).filter((o) => o.transition || o.animation || o.attrs);
    let gsapDefaults = null;
    try { gsapDefaults = w.gsap && w.gsap.defaults ? plain(w.gsap.defaults()) : null; } catch (e) {}
    return { url: location.href, libs, scripts, gsapDefaults, lenis: w.lenis && w.lenis.options ? plain(w.lenis.options) : null, scrollTriggers, restStyles };
  }

  function frame(now) {
    if (!running) return;
    frameNo++;
    const r = root ? root.getBoundingClientRect() : null;
    frames.push({ t: now, top: r ? R4(r.top / innerHeight) : null, v: targets.map(read) });
    captureAnims(now);
    if (frameNo % 6 === 0) captureGsap(now);
    requestAnimationFrame(frame);
  }

  function reset() { frames = []; anims = []; tweens = []; marks = {}; trigger = null; triggerRect = null; seen = new WeakSet(); seenTw = new WeakSet(); frameNo = 0; }

  window.__mp = {
    watch,
    root: () => root,
    rect: () => (root ? rectOf(root) : null),
    // Time mode: one sample per animation frame until stop().
    start() { reset(); running = true; captureGsap(performance.now()); requestAnimationFrame(frame); return targets.length; },
    mark(name) { const now = performance.now(); marks[name] = now; if (name === 'trigger') { trigger = now; triggerRect = root ? rectOf(root) : null; } return now; },
    // Scroll mode: one sample per call, keyed by where the element's top is on screen.
    beginScroll() { reset(); captureGsap(performance.now()); },
    sig() { return JSON.stringify(targets.map(read)); },
    push() {
      const r = root.getBoundingClientRect(), top = R4(r.top / innerHeight);
      frames.push({ t: top, top, v: targets.map(read) });
      captureAnims(performance.now()); captureGsap(performance.now());
      return { top, bottom: R4(r.bottom / innerHeight) };
    },
    armOnLoad(selector, nth, deep, max) {
      const go = () => { if (watch(selector, nth, deep, max)) { this.start(); trigger = 0; marks.trigger = 0; } else requestAnimationFrame(go); };
      requestAnimationFrame(go);
    },
    stop(opts) {
      running = false;
      const scroll = opts && opts.mode === 'scroll';
      const t0 = scroll ? 0 : trigger !== null ? trigger : frames.length ? frames[0].t : 0;
      const series = {};
      targets.forEach((tg, i) => {
        const chans = {};
        frames.forEach((f, k) => {
          const v = f.v[i];
          Object.keys(v).forEach((c) => { if (!chans[c]) chans[c] = new Array(frames.length).fill(null); chans[c][k] = v[c]; });
        });
        Object.keys(chans).forEach((c) => {
          const vals = chans[c].filter((x) => x !== null);
          if (vals.length && Math.max.apply(null, vals) - Math.min.apply(null, vals) > 1e-9) (series[tg.label] = series[tg.label] || {})[c] = chans[c];
        });
      });
      const rel = (x) => R2(x - t0);
      return {
        version: 1, mode: scroll ? 'scroll' : 'time', url: location.href,
        viewport: { w: innerWidth, h: innerHeight }, triggered: scroll || trigger !== null,
        epoch0: scroll ? null : performance.timeOrigin + t0, rect: triggerRect || (root ? rectOf(root) : null),
        t: frames.map((f) => (scroll ? f.t : rel(f.t))), top: frames.map((f) => f.top),
        labels: targets.map((t) => t.label), parents: targets.map((t) => t.parent), series,
        anims: anims.map((a) => Object.assign({}, a, { t: scroll ? null : rel(a.t) })),
        tweens: tweens.map((a) => Object.assign({}, a, { t: scroll ? null : rel(a.t) })),
        marks: Object.keys(marks).reduce((o, k) => { o[k] = rel(marks[k]); return o; }, {}),
        info: info(),
      };
    },
  };
})();
`

/** Closes a cookie / consent banner: the vendor's Reject button, else any Reject/Accept-style button in it. */
const CLOSE_BANNERS = String.raw`(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const known = ['#CybotCookiebotDialogBodyButtonDecline', '#CybotCookiebotDialogBodyLevelButtonLevelOptinDeclineAll', '#onetrust-reject-all-handler', '.cky-btn-reject', '#didomi-notice-disagree-button', '.cmplz-deny', '[data-cookiefirst-action="reject"]', '.iubenda-cs-reject-btn', '#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll', '#onetrust-accept-btn-handler', '.cky-btn-accept', '#didomi-notice-agree-button', '.cmplz-accept', '.iubenda-cs-accept-btn'];
  for (const s of known) { const el = document.querySelector(s); if (el && vis(el)) { el.click(); return s; } }
  const boxes = document.querySelectorAll('[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i],[id*=gdpr i],[class*=gdpr i],[aria-label*=cookie i],[aria-label*=consent i]');
  const buttons = [];
  boxes.forEach((b) => b.querySelectorAll('button,a,[role=button]').forEach((x) => { if (vis(x)) buttons.push(x); }));
  const words = ['reject all', 'reject', 'decline all', 'decline', 'deny', 'only necessary', 'necessary only', 'refuse', 'accept all', 'accept', 'allow all', 'agree', 'got it', 'ok'];
  for (const w of words) {
    const b = buttons.find((x) => { const t = (x.textContent || '').trim().toLowerCase(); return t.length < 40 && t.indexOf(w) === 0; });
    if (b) { b.click(); return (b.textContent || '').trim(); }
  }
  return null;
})()`
/** What sits on top of the watched element's centre, when it is not the element itself (null = clear). */
const COVERED = String.raw`(() => {
  const r = __mp.rect(), root = __mp.root(), el = document.elementFromPoint(r.x + r.w / 2, r.y + r.h / 2);
  if (!el || root.contains(el) || el.contains(root)) return null;
  return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList.length ? '.' + Array.prototype.slice.call(el.classList, 0, 2).join('.') : '');
})()`

// ---------------------------------------------------------------------------------------------
// Types

type Rect = { x: number; y: number; w: number; h: number }
type Raw = {
  version: 1
  mode: 'time' | 'scroll'
  url: string
  viewport: { w: number; h: number }
  triggered: boolean
  epoch0: number | null
  rect: Rect | null
  /** ms from the trigger (time mode), or where the element's top is, in screen heights (scroll mode) */
  t: number[]
  top: (number | null)[]
  labels: string[]
  parents: number[]
  series: Record<string, Record<string, (number | null)[]>>
  anims: Record<string, unknown>[]
  tweens: Record<string, unknown>[]
  marks: Record<string, number>
  info: {
    url: string
    libs: string[]
    scripts: string[]
    gsapDefaults: unknown
    lenis: unknown
    scrollTriggers: unknown[]
    restStyles: { label: string; transition?: string; animation?: string; attrs?: string[] }[]
  }
  trigger?: string
  selector?: string
}
type Bezier = [number, number, number, number]
type Motion = {
  label: string
  channel: string
  family: string
  /** time mode: ms from the trigger; scroll mode: element top position (screen heights) */
  start: number
  end: number
  duration: number
  from: number
  to: number
  ease?: { bezier: Bezier; name?: string; maxError: number }
  /** how far past the end value it goes, as a share of the distance (spring-like) */
  overshoot?: number
  /** still moving when the recording ended: constant speed per second (loops, marquees) */
  speed?: number
  /** time mode: where the element's top was on screen when this started */
  startTop?: number | null
}
type Stagger = { family: string; labels: string[]; step: number; first: number }
type Analysis = {
  url: string
  mode: 'time' | 'scroll'
  trigger: string
  selector: string
  viewport: { w: number; h: number }
  fromFirstMove: boolean
  motions: Motion[]
  staggers: Stagger[]
  strip?: string
  stripTimes?: number[]
  raw: Pick<Raw, 'anims' | 'tweens' | 'info' | 'marks'>
}

// ---------------------------------------------------------------------------------------------
// Easing: cubic-bezier maths, fitting, and the named curves of CSS, GSAP and Motion.

const NAMED: [string, Bezier][] = [
  ['linear / none', [0, 0, 1, 1]],
  ['CSS ease', [0.25, 0.1, 0.25, 1]],
  ['CSS ease-in / Motion easeIn', [0.42, 0, 1, 1]],
  ['CSS ease-out / Motion easeOut', [0, 0, 0.58, 1]],
  ['CSS ease-in-out / Motion easeInOut', [0.42, 0, 0.58, 1]],
  ['power1.in / quad.in', [0.55, 0.085, 0.68, 0.53]],
  ['power1.out / quad.out (GSAP default)', [0.25, 0.46, 0.45, 0.94]],
  ['power1.inOut / quad.inOut', [0.455, 0.03, 0.515, 0.955]],
  ['power2.in / cubic.in', [0.55, 0.055, 0.675, 0.19]],
  ['power2.out / cubic.out', [0.215, 0.61, 0.355, 1]],
  ['power2.inOut / cubic.inOut', [0.645, 0.045, 0.355, 1]],
  ['power3.in / quart.in', [0.895, 0.03, 0.685, 0.22]],
  ['power3.out / quart.out', [0.165, 0.84, 0.44, 1]],
  ['power3.inOut / quart.inOut', [0.77, 0, 0.175, 1]],
  ['power4.in / quint.in', [0.755, 0.05, 0.855, 0.06]],
  ['power4.out / quint.out', [0.23, 1, 0.32, 1]],
  ['power4.inOut / quint.inOut', [0.86, 0, 0.07, 1]],
  ['sine.in', [0.47, 0, 0.745, 0.715]],
  ['sine.out', [0.39, 0.575, 0.565, 1]],
  ['sine.inOut', [0.445, 0.05, 0.55, 0.95]],
  ['expo.in', [0.95, 0.05, 0.795, 0.035]],
  ['expo.out', [0.19, 1, 0.22, 1]],
  ['expo.inOut', [1, 0, 0, 1]],
  ['circ.in', [0.6, 0.04, 0.98, 0.335]],
  ['circ.out / Motion circOut', [0.075, 0.82, 0.165, 1]],
  ['circ.inOut', [0.785, 0.135, 0.15, 0.86]],
  ['back.in', [0.6, -0.28, 0.735, 0.045]],
  ['back.out / Motion backOut', [0.175, 0.885, 0.32, 1.275]],
  ['back.inOut', [0.68, -0.55, 0.265, 1.55]],
]

function bez(p1: number, p2: number, s: number): number {
  const u = 1 - s
  return 3 * u * u * s * p1 + 3 * u * s * s * p2 + s * s * s
}
/** y of the curve at x (bisection: robust for any control points in range). */
function curveY(c: Bezier, x: number): number {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2
    if (bez(c[0], c[2], m) < x) lo = m
    else hi = m
  }
  return bez(c[1], c[3], (lo + hi) / 2)
}
function curveError(c: Bezier, pts: [number, number][]): number {
  let sum = 0
  for (const [x, y] of pts) sum += (curveY(c, x) - y) ** 2
  return sum
}
function curveDistance(a: Bezier, b: Bezier): number {
  let max = 0
  for (let i = 0; i <= 40; i++) max = Math.max(max, Math.abs(curveY(a, i / 40) - curveY(b, i / 40)))
  return max
}
/** Least-squares cubic-bezier through the progress points: coarse grid, then pattern search. */
function fitBezier(pts: [number, number][]): { bezier: Bezier; name?: string; maxError: number } {
  const sample = pts.length > 40 ? pts.filter((_, i) => i % Math.ceil(pts.length / 40) === 0) : pts
  const use: [number, number][] = [[0, 0], ...sample, [1, 1]]
  let best: Bezier = [0.25, 0.1, 0.25, 1]
  let bestErr = curveError(best, use)
  for (const [, c] of NAMED) {
    const e = curveError(c, use)
    if (e < bestErr) [best, bestErr] = [c, e]
  }
  for (let x1 = 0; x1 <= 1; x1 += 0.125)
    for (let x2 = 0; x2 <= 1; x2 += 0.125)
      for (let y1 = -0.5; y1 <= 1.5; y1 += 0.125)
        for (let y2 = -0.5; y2 <= 1.5; y2 += 0.125) {
          const c: Bezier = [x1, y1, x2, y2]
          const e = curveError(c, use)
          if (e < bestErr) [best, bestErr] = [c, e]
        }
  for (const step of [0.06, 0.03, 0.015, 0.006, 0.003]) {
    let improved = true
    while (improved) {
      improved = false
      for (let k = 0; k < 4; k++)
        for (const dir of [-1, 1]) {
          const c = [...best] as Bezier
          c[k] += dir * step
          if (k % 2 === 0) c[k] = Math.min(1, Math.max(0, c[k]))
          const e = curveError(c, use)
          if (e < bestErr - 1e-12) [best, bestErr, improved] = [c, e, true]
        }
    }
  }
  const bezier = best.map((n) => Math.round(n * 1000) / 1000) as Bezier
  const maxErr = (c: Bezier) => Math.max(...pts.map(([x, y]) => Math.abs(curveY(c, x) - y)))
  const fitted = maxErr(bezier)
  // A named curve that fits as well (within 1%) is the cleaner answer: use its exact numbers.
  const named = NAMED.map(([n, c]) => ({ n, c, e: maxErr(c) })).sort((a, b) => a.e - b.e)[0]
  const r3 = (n: number) => Math.round(n * 1000) / 1000
  if (named.e <= fitted + 0.01) return { bezier: named.c, name: named.n, maxError: r3(named.e) }
  return { bezier, maxError: r3(fitted) }
}

// ---------------------------------------------------------------------------------------------
// Analysis: frame series → motions (what moved, when, how).

function familyOf(channel: string): string {
  return channel.split('.')[0]
}
function epsFor(channel: string): number {
  const f = familyOf(channel)
  if (f === 'opacity') return 0.01
  if (f === 'scaleX' || f === 'scaleY') return 0.004
  if (f === 'rotate') return 0.2
  if ((f === 'color' || f === 'bg') && channel.endsWith('.a')) return 0.01
  if (f === 'color' || f === 'bg') return 2
  if (f === 'blur') return 0.2
  return 0.5
}
function unitOf(channel: string): string {
  const f = familyOf(channel)
  if (['x', 'y', 'width', 'height', 'blur'].includes(f)) return 'px'
  if (f === 'rotate') return '°'
  return ''
}
const median = (a: number[]): number => {
  const s = [...a].sort((x, y) => x - y)
  return s.length ? s[Math.floor(s.length / 2)] : 0
}
const round = (n: number, d = 2): number => Math.round(n * 10 ** d) / 10 ** d

/** Split a scroll run [a, b] where the rate of change jumps (×2.5) or reverses, recursively. */
function splitAtBends(
  pts: [number, number, number | null][],
  a: number,
  b: number,
): [number, number][] {
  if (b - a < 6) return [[a, b]]
  const rate = (i: number) => (pts[i][1] - pts[i - 1][1]) / (pts[i][0] - pts[i - 1][0] || 1e-9)
  let best = -1
  let bestScore = 0
  for (let k = a + 3; k <= b - 2; k++) {
    const before = median([rate(k - 2), rate(k - 1), rate(k)])
    const after = median([rate(k + 1), rate(Math.min(b, k + 2)), rate(Math.min(b, k + 3))])
    const big = Math.max(Math.abs(before), Math.abs(after))
    if (big < 1e-9) continue
    const score =
      Math.sign(before) !== Math.sign(after) &&
      Math.min(Math.abs(before), Math.abs(after)) > big * 0.1
        ? 100
        : big / Math.max(Math.min(Math.abs(before), Math.abs(after)), 1e-9)
    if (score > bestScore) [best, bestScore] = [k, score]
  }
  if (best < 0 || bestScore < 2.5) return [[a, b]]
  // Medians blur the bend by a point or two: keep the split where both parts are straightest.
  const sse = (i: number, j: number) => {
    const n = j - i + 1
    const xs = pts.slice(i, j + 1).map((p) => p[0])
    const ys = pts.slice(i, j + 1).map((p) => p[1])
    const mx = xs.reduce((s, x) => s + x, 0) / n
    const my = ys.reduce((s, y) => s + y, 0) / n
    const sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0) || 1e-12
    const slope = xs.reduce((s, x, k) => s + (x - mx) * (ys[k] - my), 0) / sxx
    return ys.reduce((s, y, k) => s + (y - my - slope * (xs[k] - mx)) ** 2, 0)
  }
  let split = best
  for (let k = Math.max(a + 2, best - 2); k <= Math.min(b - 2, best + 2); k++)
    if (sse(a, k) + sse(k, b) < sse(a, split) + sse(split, b)) split = k
  best = split
  return [...splitAtBends(pts, a, best), ...splitAtBends(pts, best, b)]
}

function findMotions(raw: Raw): Motion[] {
  const scroll = raw.mode === 'scroll'
  const motions: Motion[] = []
  for (const [label, channels] of Object.entries(raw.series)) {
    for (const [channel, values] of Object.entries(channels)) {
      const pts: [number, number, number | null][] = []
      values.forEach((v, i) => {
        if (v !== null) pts.push([raw.t[i], v, raw.top[i]])
      })
      if (pts.length < 3) continue
      const eps = epsFor(channel)
      const tiny = eps / 20
      const gap = scroll ? 2 : 4
      const groups: [number, number][] = []
      let gs = -1
      let last = -1
      for (let i = 1; i < pts.length; i++) {
        if (Math.abs(pts[i][1] - pts[i - 1][1]) <= tiny) continue
        if (gs < 0 || i - last > gap) {
          if (gs >= 0) groups.push([gs, last])
          gs = i - 1
        }
        last = i
      }
      if (gs >= 0) groups.push([gs, last])
      // Scroll-linked motion often has several straight parts (e.g. -7° → 0° until the middle of
      // the screen, then a slower 0° → 2°): split each run where the rate changes sharply.
      const pieces = scroll ? groups.flatMap(([a, b]) => splitAtBends(pts, a, b)) : groups
      for (const [a, b] of pieces) {
        const from = pts[a][1]
        const to = pts[b][1]
        const amp = to - from
        const span = pts.slice(a, b + 1)
        const dev = Math.max(...span.map((p) => Math.abs(p[1] - from)))
        if (Math.abs(amp) < eps && dev < eps) continue
        const stillMoving = !scroll && b === pts.length - 1 && b - a > 6
        const motion: Motion = {
          label,
          channel,
          family: familyOf(channel),
          start: round(pts[a][0]),
          end: round(pts[b][0]),
          duration: 0,
          from: round(from, 4),
          to: round(to, 4),
          startTop: pts[a][2],
        }
        if (stillMoving) {
          // Loops and marquees: the typical speed, ignoring the jump back at each loop.
          const v: number[] = []
          for (let i = a + 1; i <= b; i++) {
            const dt = pts[i][0] - pts[i - 1][0]
            if (dt > 0) v.push(((pts[i][1] - pts[i - 1][1]) / dt) * 1000)
          }
          motion.speed = round(median(v))
        } else if (Math.abs(amp) >= eps) {
          // The end is the last frame that still changed: long eased tails count (735ms means 735ms).
          const peak = Math.max(...span.map((p) => ((p[1] - to) * Math.sign(amp)) / Math.abs(amp)))
          if (peak > 0.02) motion.overshoot = round(peak, 3)
          const d = motion.end - motion.start
          if (d !== 0) {
            const prog: [number, number][] = span
              .filter((p) => (p[0] - motion.start) / d <= 1.0001)
              .map((p) => [
                Math.min(1, Math.max(0, (p[0] - motion.start) / d)),
                (p[1] - from) / amp,
              ])
            if (prog.length >= 3) motion.ease = fitBezier(prog)
          }
        }
        motion.duration = round(Math.abs(motion.end - motion.start), scroll ? 3 : 1)
        motions.push(motion)
      }
    }
  }
  // Width, height and text colour flow from parent to child: keep only the outermost element.
  const index = new Map(raw.labels.map((l, i) => [l, i]))
  const ancestors = (label: string): string[] => {
    const out: string[] = []
    let i = raw.parents[index.get(label) ?? -1] ?? -1
    while (i >= 0) {
      out.push(raw.labels[i])
      i = raw.parents[i]
    }
    return out
  }
  const sameTiming = (m: Motion, o: Motion) =>
    o.channel === m.channel &&
    Math.abs(o.start - m.start) <= (scroll ? 0.02 : 25) &&
    Math.abs(o.duration - m.duration) <= (scroll ? 0.04 : 50)
  return motions
    .filter((m) => {
      if (!['width', 'height', 'color'].includes(m.family)) return true
      const up = ancestors(m.label)
      return !motions.some((o) => o !== m && up.includes(o.label) && sameTiming(m, o))
    })
    .sort((x, y) => (scroll ? y.start - x.start : x.start - y.start))
}

function findStaggers(motions: Motion[]): Stagger[] {
  const out: Stagger[] = []
  const used = new Set<Motion>()
  for (const m of motions) {
    if (used.has(m) || m.speed !== undefined) continue
    const amp = Math.abs(m.to - m.from)
    const group = motions.filter(
      (o) =>
        !used.has(o) &&
        o.family === m.family &&
        o.speed === undefined &&
        Math.abs(Math.abs(o.to - o.from) - amp) <= amp * 0.15 &&
        Math.abs(o.duration - m.duration) <= Math.max(m.duration * 0.2, 0.02),
    )
    const byLabel = new Map<string, Motion>()
    for (const o of group) if (!byLabel.has(o.label)) byLabel.set(o.label, o)
    const list = [...byLabel.values()].sort((a, b) => Math.abs(a.start) - Math.abs(b.start))
    if (list.length < 3) continue
    const diffs = list.slice(1).map((o, i) => Math.abs(o.start - list[i].start))
    const step = median(diffs)
    if (step <= 0.008 && step < 8) continue
    if (diffs.some((d) => Math.abs(d - step) > step * 0.4)) continue
    for (const o of list) used.add(o)
    out.push({
      family: m.family,
      labels: list.map((o) => o.label),
      step: round(step, 3),
      first: list[0].start,
    })
  }
  return out
}

function analyze(raw: Raw, trigger: string, selector: string): Analysis {
  let motions = findMotions(raw)
  // A trace with no trigger mark (Claude in Chrome): count time from the first movement.
  const fromFirstMove = raw.mode === 'time' && !raw.triggered && motions.length > 0
  if (fromFirstMove) {
    const t0 = Math.min(...motions.map((m) => m.start))
    motions = motions.map((m) => ({ ...m, start: round(m.start - t0), end: round(m.end - t0) }))
  }
  return {
    url: raw.url,
    mode: raw.mode,
    trigger,
    selector,
    viewport: raw.viewport,
    fromFirstMove,
    motions,
    staggers: findStaggers(motions),
    raw: { anims: raw.anims, tweens: raw.tweens, info: raw.info, marks: raw.marks },
  }
}

// ---------------------------------------------------------------------------------------------
// Report

function fmt(n: number, channel: string): string {
  const f = familyOf(channel)
  const d = f === 'opacity' || f.startsWith('scale') || channel.endsWith('.a') ? 3 : 1
  return `${round(n, d)}${unitOf(channel)}`
}
function bezierText(c: Bezier): string {
  return `[${c.join(', ')}]`
}
function motionCode(m: Motion, mode: 'time' | 'scroll'): string {
  if (m.speed !== undefined)
    return `linear loop at ${Math.abs(m.speed)}${unitOf(m.channel)}/s (CSS @keyframes on transform)`
  if (mode === 'scroll') {
    const ease =
      m.ease && curveDistance(m.ease.bezier, [0, 0, 1, 1]) > 0.05
        ? `, { ease: ${bezierText(m.ease.bezier)} }`
        : ''
    return `useScroll({ offset: ["0 ${round(m.start, 2)}", "0 ${round(m.end, 2)}"] }) → useTransform(p, [0, 1], [${fmt(m.from, m.channel)}, ${fmt(m.to, m.channel)}]${ease})`
  }
  const parts = [`duration: ${round(m.duration / 1000, 3)}`]
  if (m.start > 0) parts.push(`delay: ${round(m.start / 1000, 3)}`)
  if (m.overshoot)
    parts.push(
      `type: "spring", bounce: ~${round(Math.min(0.9, m.overshoot * 2.2), 2)}, visualDuration: ${round(m.duration / 1000, 2)}`,
    )
  else if (m.ease) parts.push(`ease: ${bezierText(m.ease.bezier)}`)
  return `{ ${parts.join(', ')} }`
}

function report(a: Analysis): string {
  const scroll = a.mode === 'scroll'
  const L: string[] = []
  L.push(`# Motion probe: ${a.url}`, '')
  L.push(`Trigger **${a.trigger}** on \`${a.selector}\` · window ${a.viewport.w}×${a.viewport.h}`)
  L.push(
    `Libraries seen: ${a.raw.info.libs.length ? a.raw.info.libs.join(', ') : 'none detected (CSS or bundled code)'}`,
    '',
  )
  if (a.fromFirstMove)
    L.push('_No trigger mark in this trace: times count from the first movement._', '')
  L.push(
    scroll
      ? '## Measured motion (by scroll position)'
      : '## Measured motion (time from the trigger)',
    '',
  )
  if (scroll)
    L.push(
      'Position = where the element’s **top** is on screen: 1 = bottom edge, 0.5 = middle, 0 = top edge.',
      '',
      '| Element | What | From → to | Starts at | Ends at | Curve | Motion code |',
      '|---|---|---|---|---|---|---|',
    )
  else
    L.push(
      '| Element | What | From → to | Starts | Lasts | Easing | Motion code |',
      '|---|---|---|---|---|---|---|',
    )
  if (!a.motions.length) L.push('| — | nothing moved | | | | | |')
  for (const m of a.motions) {
    const ease =
      m.speed !== undefined
        ? `constant ${Math.abs(m.speed)}${unitOf(m.channel)}/s, still moving at the end`
        : m.ease
          ? `${bezierText(m.ease.bezier)}${m.ease.name ? ` ≈ ${m.ease.name}` : ''}${m.ease.maxError > 0.08 ? ` (rough fit, ±${m.ease.maxError})` : ''}`
          : '—'
    const extra = m.overshoot ? ` · overshoots ${round(m.overshoot * 100, 0)}%` : ''
    const when = scroll
      ? round(m.start, 3)
      : `${m.start}ms${m.startTop != null && a.trigger === 'scroll' ? ` (top at ${round(m.startTop, 2)})` : ''}`
    const lasts = scroll ? round(m.end, 3) : `${m.duration}ms`
    L.push(
      `| ${m.label} | ${m.channel} | ${fmt(m.from, m.channel)} → ${fmt(m.to, m.channel)} | ${when} | ${lasts} | ${ease}${extra} | \`${motionCode(m, a.mode)}\` |`,
    )
  }
  if (a.staggers.length) {
    L.push('', '### Staggers', '')
    for (const s of a.staggers)
      L.push(
        `- ${s.family}: ${s.labels.length} elements, one every ${scroll ? s.step : `${s.step}ms`} (from ${s.first}${scroll ? '' : 'ms'}): ${s.labels.join(', ')}`,
      )
  }
  L.push('', '## What the page says about itself', '')
  if (a.raw.anims.length) {
    L.push('### Running animations captured (CSS transitions, CSS animations, Web Animations)', '')
    for (const x of a.raw.anims.slice(0, 40))
      L.push(
        `- ${x.label}: ${x.kind} \`${x.name}\` ${x.duration}ms, delay ${x.delay}ms, \`${x.easing}\`, ${x.iterations}× ${x.direction}; keyframes \`${JSON.stringify(x.keyframes)}\``,
      )
    L.push('')
  }
  if (a.raw.tweens.length) {
    L.push('### GSAP tweens on these elements', '')
    for (const x of a.raw.tweens.slice(0, 40)) L.push(`- \`${JSON.stringify(x)}\``)
    L.push('')
  }
  if (a.raw.info.scrollTriggers.length) {
    L.push('### ScrollTriggers', '')
    for (const x of a.raw.info.scrollTriggers) L.push(`- \`${JSON.stringify(x)}\``)
    L.push('')
  }
  if (a.raw.info.gsapDefaults)
    L.push(`GSAP defaults: \`${JSON.stringify(a.raw.info.gsapDefaults)}\``, '')
  if (a.raw.info.lenis) L.push(`Lenis options: \`${JSON.stringify(a.raw.info.lenis)}\``, '')
  if (a.raw.info.restStyles.length) {
    L.push('### Declared on the elements (at rest)', '')
    for (const x of a.raw.info.restStyles)
      L.push(
        `- ${x.label}: ${[x.transition && `transition \`${x.transition}\``, x.animation && `animation \`${x.animation}\``, x.attrs?.join(' ')].filter(Boolean).join(' · ')}`,
      )
    L.push('')
  }
  if (a.raw.info.scripts.length) {
    L.push('### Scripts (to read the source when the numbers need it)', '')
    for (const s of a.raw.info.scripts) L.push(`- ${s}`)
    L.push('')
  }
  if (a.strip)
    L.push(
      '## Frames',
      '',
      `\`${a.strip}\`: 8 frames at ${a.stripTimes?.map((t) => (scroll ? round(t, 2) : `${Math.round(t)}ms`)).join(', ')}`,
      '',
    )
  return L.join('\n')
}

// ---------------------------------------------------------------------------------------------
// Frames → strip.png (ffmpeg)

function hasFfmpeg(): boolean {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

function writeStrip(
  dir: string,
  images: Buffer[],
  crop: Rect | null,
  viewport: { w: number; h: number },
): string | undefined {
  if (images.length < 2 || !hasFfmpeg()) return undefined
  images.forEach((img, i) => {
    writeFileSync(join(dir, 'frames', `f${i}.jpg`), img)
  })
  const filters: string[] = []
  if (crop) {
    const pad = 32
    const x = Math.max(0, Math.floor(crop.x - pad))
    const y = Math.max(0, Math.floor(crop.y - pad))
    const w = Math.min(viewport.w - x, Math.ceil(crop.w + pad * 2))
    const h = Math.min(viewport.h - y, Math.ceil(crop.h + pad * 2))
    if (w > 10 && h > 10) filters.push(`crop=${w}:${h}:${x}:${y}`)
  }
  filters.push('scale=-2:280', `tile=${images.length}x1:padding=6:color=white`)
  const out = join(dir, 'strip.png')
  try {
    execFileSync('ffmpeg', [
      '-y',
      '-loglevel',
      'error',
      '-framerate',
      '1',
      '-i',
      join(dir, 'frames', 'f%d.jpg'),
      '-vf',
      filters.join(','),
      '-frames:v',
      '1',
      out,
    ])
    return out
  } catch {
    return undefined
  }
}

// ---------------------------------------------------------------------------------------------
// Capture with Playwright

const W = Number(args.width)
const H = Number(args.height)

async function startScreencast(context: BrowserContext, page: Page) {
  const list: { ts: number; data: Buffer }[] = []
  if (args['no-frames']) return { list, stop: async () => {} }
  const cdp = await context.newCDPSession(page)
  cdp.on('Page.screencastFrame', (f) => {
    list.push({
      ts: (f.metadata.timestamp ?? Date.now() / 1000) * 1000,
      data: Buffer.from(f.data, 'base64'),
    })
    void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 75,
    maxWidth: W,
    maxHeight: H,
    everyNthFrame: 1,
  })
  return {
    list,
    stop: async (): Promise<void> => {
      await cdp.send('Page.stopScreencast').catch(() => {})
    },
  }
}

async function capture(): Promise<void> {
  const target = positionals[0]
  const selector = args.selector
  if (!target || !selector) fail('give a URL or path and --selector (pnpm motion:probe --help)')
  const trigger = args.trigger
  if (!['load', 'hover', 'click', 'scroll', 'scrub'].includes(trigger))
    fail(`unknown --trigger ${trigger}`)
  const url = /^https?:\/\//.test(target)
    ? target
    : new URL(target.startsWith('/') ? target : `/${target}`, args.base).toString()
  const nth = Number(args.nth) - 1
  const deep = !args.shallow
  const max = Number(args.max)
  const duration = Number(args.duration)
  const name =
    args.name ??
    `${new URL(url).hostname.replace(/^www\./, '')}-${selector}-${trigger}${args.reduced ? '-reduced' : ''}`
      .replace(/[^a-z0-9.]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 80)
  const dir = join(args.out, name)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(join(dir, 'frames'), { recursive: true })

  const browser = await chromium.launch({ headless: !args.headed })
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: 1,
    reducedMotion: args.reduced ? 'reduce' : 'no-preference',
  })
  await context.addInitScript({ content: PROBE })
  if (trigger === 'load')
    await context.addInitScript({
      content: `if (window.top === window) window.__mp.armOnLoad(${JSON.stringify(selector)}, ${nth}, ${deep}, ${max})`,
    })
  const page = await context.newPage()
  const screencast =
    trigger === 'scrub' ? { list: [], stop: async () => {} } : await startScreencast(context, page)
  const blocked = (why: string) =>
    fail(
      `${url}: ${why}. If the site blocks automated browsers, retry with --headed, or measure it in Claude in Chrome (pnpm motion:probe --snippet).`,
    )

  const res = await page
    .goto(url, { waitUntil: 'load', timeout: 60_000 })
    .catch((e: Error) => blocked(e.message))
  if (!res || res.status() >= 400) blocked(`answered ${res?.status()}`)
  const title = await page.title()
  if (/just a moment|attention required|access denied|verify you are human/i.test(title))
    blocked(`shows a bot check ("${title}")`)

  const ev = <T>(js: string) => page.evaluate(js) as Promise<T>
  // Cookie banners cover the page and swallow the mouse: close them first (Reject when offered).
  const closeBanners = async () => {
    if (args.dismiss) await page.click(args.dismiss, { timeout: 5000 }).catch(() => {})
    const closed = await ev<string | null>(CLOSE_BANNERS)
    if (closed) {
      console.log(`  closed a cookie banner ("${closed}")`)
      await page.waitForTimeout(700)
    }
  }
  let raw: Raw
  const frameImages: Buffer[] = []
  let stripTimes: number[] = []
  let crop: Rect | null = null

  if (trigger === 'load') {
    await page.waitForTimeout(duration)
    raw = await ev<Raw>('__mp.stop()')
    if (!raw.labels.length) fail(`no element matches ${selector} (match ${nth + 1}) on ${url}`)
  } else {
    await ev('document.fonts.ready.then(() => true)')
    await page.waitForTimeout(Number(args.wait))
    await closeBanners()
    const count = await ev<number>(
      `__mp.watch(${JSON.stringify(selector)}, ${nth}, ${deep}, ${max})`,
    )
    if (!count) fail(`no element matches ${selector} (match ${nth + 1}) on ${url}`)

    if (trigger === 'scrub') {
      // Element top starts just below the screen; step the wheel until it has left the top.
      await ev(
        `(() => { const r = __mp.rect(); window.scrollTo({ top: scrollY + r.y - innerHeight * 1.1, behavior: 'instant' }) })()`,
      )
      await page.mouse.move(W / 2, H / 2)
      await page.waitForTimeout(1200)
      await ev('__mp.beginScroll()')
      const shots: Buffer[] = []
      for (let i = 0; i < 400; i++) {
        let sig = ''
        for (let k = 0; k < 12; k++) {
          const next = await ev<string>('__mp.sig()')
          if (next === sig) break
          sig = next
          await page.waitForTimeout(50)
        }
        const pos = await ev<{ top: number; bottom: number }>('__mp.push()')
        if (!args['no-frames']) shots.push(await page.screenshot({ type: 'jpeg', quality: 60 }))
        if (pos.bottom < -0.05) break
        await page.mouse.wheel(0, Number(args.step))
      }
      raw = await ev<Raw>(`__mp.stop({ mode: 'scroll' })`)
      const pick = Array.from({ length: Math.min(8, shots.length) }, (_, i) =>
        Math.round((i * (shots.length - 1)) / 7),
      )
      for (const i of pick) frameImages.push(shots[i])
      stripTimes = pick.map((i) => raw.t[i])
    } else {
      if (trigger === 'scroll')
        await ev(
          `(() => { const r = __mp.rect(); window.scrollTo({ top: scrollY + r.y - innerHeight * 1.15, behavior: 'instant' }) })()`,
        )
      else await ev(`__mp.root().scrollIntoView({ block: 'center', behavior: 'instant' })`)
      await page.mouse.move(2, H - 2)
      await page.waitForTimeout(1200)
      await ev('__mp.start()')
      await page.waitForTimeout(250)
      const r = await ev<Rect>('__mp.rect()')
      if (trigger !== 'scroll') {
        // The mouse must land on the element, not on a banner or overlay above it.
        let cover = await ev<string | null>(COVERED)
        if (cover) {
          await closeBanners()
          cover = await ev<string | null>(COVERED)
        }
        if (cover)
          fail(
            `${cover} covers ${selector}, so the ${trigger} never reaches it. Close it with --dismiss "<css of its close button>".`,
          )
      }
      await ev(`__mp.mark('trigger')`)
      if (trigger === 'hover') await page.mouse.move(r.x + r.w / 2, r.y + r.h / 2, { steps: 4 })
      else if (trigger === 'click') await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2)
      else {
        // Scroll like a visitor: wheel until the element's top reaches 40% of the screen.
        await page.mouse.move(W / 2, H / 2)
        const distance = Math.max(0, r.y - H * 0.4)
        for (let d = 0; d < distance; d += 100) {
          await page.mouse.wheel(0, Math.min(100, distance - d))
          await page.waitForTimeout(16)
        }
      }
      await page.waitForTimeout(duration)
      if (args.leave && trigger === 'hover') {
        await ev(`__mp.mark('leave')`)
        await page.mouse.move(2, H - 2, { steps: 4 })
        await page.waitForTimeout(duration)
      }
      raw = await ev<Raw>('__mp.stop()')
      if (trigger === 'hover' || trigger === 'click') crop = raw.rect
    }
  }
  await screencast.stop()
  await browser.close()
  raw.trigger = trigger
  raw.selector = selector
  writeFileSync(join(dir, 'probe.json'), JSON.stringify(raw))

  const analysis = analyze(
    raw,
    trigger + (args.leave ? ' (+ leave)' : '') + (args.reduced ? ', reduced motion' : ''),
    selector,
  )

  if (raw.mode === 'time' && screencast.list.length && raw.epoch0) {
    const ends = analysis.motions.filter((m) => m.speed === undefined).map((m) => m.end)
    const total = (raw.t[raw.t.length - 1] ?? duration) as number
    const span = Math.min(total, Math.max(400, ...ends) + 150)
    stripTimes = Array.from({ length: 8 }, (_, i) => -80 + ((span + 80) * i) / 7)
    for (const t of stripTimes) {
      const at = raw.epoch0 + t
      const before = screencast.list.filter((f) => f.ts <= at)
      frameImages.push((before[before.length - 1] ?? screencast.list[0]).data)
    }
  }
  analysis.strip = writeStrip(dir, frameImages, crop, raw.viewport)
  analysis.stripTimes = stripTimes
  writeFileSync(join(dir, 'analysis.json'), JSON.stringify(analysis, null, 2))
  writeFileSync(join(dir, 'report.md'), report(analysis))
  printSummary(analysis, dir)
}

function printSummary(a: Analysis, dir: string): void {
  console.log(`\n${a.url} · ${a.trigger} · ${a.motions.length} motion(s)`)
  for (const m of a.motions.slice(0, 25)) {
    const when =
      a.mode === 'scroll'
        ? `top ${round(m.start, 2)} → ${round(m.end, 2)}`
        : `${m.start}ms +${m.duration}ms`
    const ease =
      m.speed !== undefined
        ? `${m.speed}/s loop`
        : m.ease
          ? `${bezierText(m.ease.bezier)}${m.ease.name ? ` ≈ ${m.ease.name}` : ''}`
          : ''
    console.log(
      `  ${m.label} ${m.channel}: ${fmt(m.from, m.channel)} → ${fmt(m.to, m.channel)}  ${when}  ${ease}${m.overshoot ? ` overshoot ${round(m.overshoot * 100, 0)}%` : ''}`,
    )
  }
  if (a.motions.length > 25) console.log(`  … ${a.motions.length - 25} more in the report`)
  console.log(`  libraries: ${a.raw.info.libs.join(', ') || 'none detected'}`)
  console.log(`→ ${join(dir, 'report.md')}${a.strip ? `, ${a.strip}` : ''}`)
}

// ---------------------------------------------------------------------------------------------
// Compare: reference vs ours

type Check = { ok: boolean; text: string }

function weight(m: Motion): number {
  const amp = Math.abs(m.to - m.from)
  if (m.family === 'opacity') return amp * 100
  if (m.family.startsWith('scale')) return amp * 300
  if (m.family === 'rotate') return amp * 5
  return amp
}

function compareMotions(ref: Motion, ours: Motion, mode: 'time' | 'scroll'): Check[] {
  const checks: Check[] = []
  const ampR = ref.to - ref.from
  const ampO = ours.to - ours.from
  if (ref.speed !== undefined || ours.speed !== undefined) {
    const ok =
      ref.speed !== undefined &&
      ours.speed !== undefined &&
      Math.abs(ours.speed - ref.speed) <= Math.abs(ref.speed) * 0.1
    checks.push({
      ok,
      text: `loop speed ${ref.speed ?? 'none'} vs ours ${ours.speed ?? 'none'} per s`,
    })
    return checks
  }
  if (mode === 'scroll') {
    checks.push({
      ok: Math.abs(ours.start - ref.start) <= 0.05,
      text: `starts at top ${round(ref.start, 2)} vs ours ${round(ours.start, 2)}`,
    })
    checks.push({
      ok: Math.abs(ours.end - ref.end) <= 0.05,
      text: `ends at top ${round(ref.end, 2)} vs ours ${round(ours.end, 2)}`,
    })
  } else {
    const tolStart = Math.max(50, ref.duration * 0.1)
    const tolDur = Math.max(60, ref.duration * 0.15)
    checks.push({
      ok: Math.abs(ours.start - ref.start) <= tolStart,
      text: `starts ${ref.start}ms vs ours ${ours.start}ms`,
    })
    checks.push({
      ok: Math.abs(ours.duration - ref.duration) <= tolDur,
      text: `lasts ${ref.duration}ms vs ours ${ours.duration}ms`,
    })
  }
  // Amount: same direction, and within 15% (opacity within 0.05, rotation within 1°).
  const sameDir = Math.sign(ampR) === Math.sign(ampO)
  let amountOk = sameDir
  if (ours.family === 'opacity')
    amountOk &&= Math.abs(ampO - ampR) <= 0.05 && Math.abs(ours.to - ref.to) <= 0.05
  else if (ours.family === 'rotate')
    amountOk &&= Math.abs(ampO - ampR) <= Math.max(1, Math.abs(ampR) * 0.15)
  else
    amountOk &&= Math.abs(ampO) >= Math.abs(ampR) * 0.85 && Math.abs(ampO) <= Math.abs(ampR) * 1.15
  checks.push({
    ok: amountOk,
    text: `${fmt(ref.from, ref.channel)} → ${fmt(ref.to, ref.channel)} vs ours ${fmt(ours.from, ours.channel)} → ${fmt(ours.to, ours.channel)}`,
  })
  if (ref.ease && ours.ease) {
    const d = curveDistance(ref.ease.bezier, ours.ease.bezier)
    checks.push({
      ok: d <= 0.1,
      text: `easing ${bezierText(ref.ease.bezier)} vs ours ${bezierText(ours.ease.bezier)} (curves differ by up to ${round(d * 100, 0)}%)`,
    })
  }
  if (ref.overshoot || ours.overshoot)
    checks.push({
      ok: Math.abs((ref.overshoot ?? 0) - (ours.overshoot ?? 0)) <= 0.05,
      text: `overshoot ${round((ref.overshoot ?? 0) * 100, 0)}% vs ours ${round((ours.overshoot ?? 0) * 100, 0)}%`,
    })
  return checks
}

function compare(refDir: string, oursDir: string): void {
  const load = (d: string): Analysis => {
    const f = join(d, 'analysis.json')
    if (!existsSync(f)) fail(`no analysis.json in ${d}: run the probe there first`)
    return JSON.parse(readFileSync(f, 'utf8')) as Analysis
  }
  const ref = load(refDir)
  const ours = load(oursDir)
  if (ref.mode !== ours.mode)
    fail(
      `one probe is time-based and the other scroll-based (${ref.mode} vs ${ours.mode}): use the same --trigger`,
    )
  const mode = ref.mode
  const free = new Set(ours.motions)
  const rows: { ref: Motion; ours?: Motion; checks: Check[] }[] = []
  for (const r of [...ref.motions].sort((a, b) => weight(b) - weight(a))) {
    let best: Motion | undefined
    let bestCost = Number.POSITIVE_INFINITY
    for (const o of free) {
      if (o.family !== r.family) continue
      const dirCost = Math.sign(o.to - o.from) === Math.sign(r.to - r.from) ? 0 : 3
      const cost =
        mode === 'scroll'
          ? Math.abs(o.start - r.start) * 10 + Math.abs(o.end - r.end) * 10 + dirCost
          : Math.abs(o.start - r.start) / 100 +
            Math.abs(o.duration - r.duration) / 200 +
            dirCost +
            Math.abs(Math.log((Math.abs(o.to - o.from) + 1e-6) / (Math.abs(r.to - r.from) + 1e-6)))
      if (cost < bestCost) [best, bestCost] = [o, cost]
    }
    if (best) free.delete(best)
    rows.push({ ref: r, ours: best, checks: best ? compareMotions(r, best, mode) : [] })
  }
  const extra = [...free].filter((o) => weight(o) >= 1)
  const L: string[] = [
    `# Motion compare`,
    '',
    `Reference: ${ref.url} (${ref.trigger})`,
    `Ours: ${ours.url} (${ours.trigger})`,
    '',
  ]
  let fails = 0
  for (const row of rows) {
    if (!row.ours) {
      fails++
      L.push(
        `✗ MISSING  ${row.ref.label} ${row.ref.channel} ${fmt(row.ref.from, row.ref.channel)} → ${fmt(row.ref.to, row.ref.channel)}: ours has no matching ${row.ref.family} motion`,
      )
      continue
    }
    const bad = row.checks.filter((c) => !c.ok)
    if (bad.length) fails++
    L.push(
      `${bad.length ? '✗ DIFFERS' : '✓ MATCHES'}  ${row.ref.label} ${row.ref.channel}  ↔  ours ${row.ours.label} ${row.ours.channel}`,
    )
    for (const c of row.checks) L.push(`    ${c.ok ? '✓' : '✗'} ${c.text}`)
  }
  for (const o of extra) {
    fails++
    L.push(
      `✗ EXTRA    ours ${o.label} ${o.channel} ${fmt(o.from, o.channel)} → ${fmt(o.to, o.channel)}: the reference has no such motion`,
    )
  }
  if (ref.staggers.length || ours.staggers.length)
    L.push(
      '',
      `Staggers: reference ${ref.staggers.map((s) => `${s.family} every ${s.step}`).join(', ') || 'none'} · ours ${ours.staggers.map((s) => `${s.family} every ${s.step}`).join(', ') || 'none'}`,
    )
  L.push(
    '',
    fails
      ? `${fails} difference(s). A difference the designer's note asks for ("more subtle", "half the speed") is intended: record it, do not "fix" it.`
      : 'Everything matches.',
  )
  if (ref.strip && ours.strip && existsSync(ref.strip) && existsSync(ours.strip) && hasFfmpeg()) {
    const out = join(oursDir, 'compare.png')
    try {
      execFileSync('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        '-i',
        ref.strip,
        '-i',
        ours.strip,
        '-filter_complex',
        '[0]scale=2000:-2[a];[1]scale=2000:-2[b];[a][b]vstack=inputs=2',
        out,
      ])
      L.push('', `Frames, reference above, ours below: ${out}`)
    } catch {
      /* the strips are still there to open one by one */
    }
  }
  const text = L.join('\n')
  writeFileSync(join(oursDir, 'compare.md'), `${text}\n`)
  console.log(text)
  process.exit(fails ? 1 : 0)
}

// ---------------------------------------------------------------------------------------------

if (args.help) {
  console.log(HELP)
} else if (args.snippet) {
  console.log(`// motion probe for Claude in Chrome (javascript_tool). Paste all of this once; it installs window.__mp.
// Then, in separate calls:
//   __mp.watch('<selector>', 0)              number of elements watched (0 = nothing matched)
//   __mp.start()                             then trigger it (hover / scroll / click) with the computer tool
//   JSON.stringify(__mp.stop())              once it has settled; save the text as <name>.json
//   scroll-linked: __mp.beginScroll(), then scroll a little and __mp.push() at each position, then
//   JSON.stringify(__mp.stop({ mode: 'scroll' }))
// Then: pnpm motion:probe --analyze <name>.json${PROBE}`)
} else if (args.analyze) {
  if (!existsSync(args.analyze)) fail(`no file ${args.analyze}`)
  const raw = JSON.parse(readFileSync(args.analyze, 'utf8')) as Raw
  const dir = dirname(args.analyze)
  const a = analyze(
    raw,
    raw.trigger ?? args.trigger ?? 'manual',
    raw.selector ?? args.selector ?? '(from the trace)',
  )
  writeFileSync(join(dir, 'analysis.json'), JSON.stringify(a, null, 2))
  writeFileSync(join(dir, 'report.md'), report(a))
  printSummary(a, dir)
} else if (args.compare) {
  if (positionals.length !== 2) fail('--compare needs two folders: the reference, then ours')
  compare(positionals[0], positionals[1])
} else {
  await capture()
}
