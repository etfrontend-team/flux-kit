// The live page: shows in the browser what the manager (main chat) and each agent are doing.
//
//   node live.mjs              one hook event on stdin (hooks/hooks.json calls this)
//   node live.mjs init         make docs/build-kit/live/ in the project; this switches it on
//   node live.mjs open [--once]  init, then open the page (--once: not if opened in the last 12h)
//
// It writes docs/build-kit/live/state.js, which the page (index.html beside it) reloads every
// 1.5 seconds. No server and no network: everything stays on this computer. Commands, prompts and
// file contents are never saved, only plain words such as "Editing Hero.tsx". One exception: the lessons
// inbox of this computer is copied to docs/build-kit/live/lessons.js, so the page can show the lessons.
// That folder is kept out of git, and a lesson never names a client (lessons/README.md).
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const NOW = Number(process.env.FLUX_LIVE_NOW) || Date.now() // the variable is for tests only: it replays events with their own times
const ROOT = process.env.CLAUDE_PROJECT_DIR || process.cwd()
const GUIDE = path.join(ROOT, 'docs/build-kit')
const LIVE = path.join(GUIDE, 'live')
const STATE = path.join(LIVE, 'state.js')
const LOCK = path.join(LIVE, '.lock')
const INBOX = path.join(os.homedir(), '.claude/flux-kit/LESSONS-INBOX.md') // the draft lessons of this computer
const LESSONS = path.join(LIVE, 'lessons.js')
const PREFIX = 'window.FLUX_STATE='
// Only the kit's own commands: another plugin can have a "setup" or "qa" too.
const KIT_COMMANDS = /^\/?(?:flux:)?(start|setup|build-page|build-section|fix-section|fix-animation|qa|learn)$/

// The names people read: a nickname for each agent. Its role (Build agent, Design checker…) is shown beside it on
// the page. Keep them the same as BOX in index.html and "Who does the work" in README.md.
const MANAGER = 'Chief' // the chat itself
const NAMES = {
  'setup-agent': 'Spark',
  'plan-agent': 'Chip',
  'section-builder': 'Bolt',
  'animation-agent': 'Turbo',
  'qa-agent': 'Radar',
  'qa-motion-checker': 'Echo',
  'qa-design-checker': 'Pixel',
  'qa-code-checker': 'Byte',
}

const read = (file) => {
  try {
    return fs.readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}
const clip = (text, max) => {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim()
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s
}
const plain = (md) =>
  String(md ?? '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/^\s*[#>]+\s*/gm, '') // a heading or a quote mark, never the # of a colour (#393939) or a number
const bare = (type) => String(type ?? '').replace(/^.*:/, '') // flux:section-builder -> section-builder
const nameOf = (type) => NAMES[bare(type)] || 'Helper agent'
/** "Home: What's on" -> "What's on (Home)", for the activity list. */
const taskOf = (a) => {
  const [, page, what] = a.job?.match(/^([^:]+): (.+)$/) || []
  return !a.job ? '' : `: ${!what ? a.job : page === 'Setup' ? what : `${what} (${page})`}`
}

// ---------- What is built: read from the kit's own files, never from what an agent says ----------

const rawCells = (line) => line.split(/(?<!\\)\|/).slice(1, -1)
const cells = (line) => rawCells(line).map((c) => plain(c).trim())

/** Every Markdown table in the text, as rows keyed by lower-case column name. */
function tables(text) {
  const found = []
  let table = null
  let group = ''
  for (const line of text.split('\n')) {
    if (line.startsWith('## ')) group = plain(line.slice(3)).replace(/\s*\(.*$/, '').trim()
    if (!line.startsWith('|')) {
      table = null
    } else if (!table) {
      table = { group, head: cells(line).map((h) => h.toLowerCase()), rows: [] }
      found.push(table)
    } else if (!/^\|[\s:|-]+$/.test(line)) {
      const c = cells(line)
      // The plan column keeps its link: in "[home](home.md)" only the address names the file.
      const value = (h, i) => (h === 'plan' ? rawCells(line)[i] : c[i]) ?? ''
      table.rows.push(Object.fromEntries(table.head.map((h, i) => [h, value(h, i)])))
    }
  }
  return found
}

const col = (row, start) => row[Object.keys(row).find((k) => k.startsWith(start))] ?? ''

/**
 * The header and the footer as two sections. Their plan lists smaller parts (top bar, menu, newsletter…),
 * top to bottom: those from the first one that names the footer belong to the footer.
 */
function headerAndFooter(text) {
  const whole = /^[*\s]*Status:\W*(built|complete)/im.test(text), begun = /^[*\s]*Status:\W*in progress/im.test(text)
  const rows = tables(text).find((t) => t.head.includes('status') && !t.head.includes('phase') && t.head.some((h) => /part|section/.test(h)))?.rows ?? []
  const cut = rows.findIndex((r) => /footer/i.test(Object.values(r).join(' ')))
  const status = (part) => {
    if (whole || (part.length && part.every((r) => /^(built|done)/i.test(r.status)))) return 'built'
    return part.some((r) => /^(ask|block)/i.test(r.status)) ? 'ask' : begun ? 'part' : 'todo'
  }
  return [
    { n: 'header', name: 'Header', status: status(cut > 0 ? rows.slice(0, cut) : []) },
    { n: 'footer', name: 'Footer', status: status(cut > 0 ? rows.slice(cut) : []) },
  ]
}

/**
 * The files of one plan. Since kit 1.14.0 a plan is an overview (pages/<slug>.md) and one small file for
 * each section (pages/<slug>/*.md); an older plan is the overview alone, with everything in it.
 */
function sectionFiles(slug) {
  const dir = path.join(GUIDE, 'pages', slug)
  try {
    return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => read(path.join(dir, f)))
  } catch {
    return [] // no folder: a one-file plan
  }
}

function readPlan(slug) {
  const text = read(path.join(GUIDE, 'pages', `${slug}.md`))
  if (!text) return null
  const all = tables(text)
  // Every Status is in the overview, so the inventory is read there only.
  const inventory = all.find((t) => t.head.some((h) => /section/.test(h)) && t.head.includes('status'))
  // Notes rows are in the overview (whole page) and in each section's file: count them all.
  const parts = sectionFiles(slug)
  const notes = [text, ...parts].flatMap((t) => tables(t)).filter((t) => t.head.includes('phase') && t.head.includes('status'))
  // A Status belongs in the overview only. One in a section's file means the two may disagree (plan-check.mjs says where).
  const strayStatus = parts.some((t) => /^[*\s]*Status:/im.test(t))
  // plain() drops the "#" heading, so the number column is keyed ''.
  const motion = notes.flatMap((t) => t.rows).filter((r) => /animation/i.test(r.phase))
  return {
    sections: (inventory?.rows ?? [])
      .filter((r) => /^\d/.test(r[''] ?? ''))
      .map((r) => ({
        n: r[''],
        // "Hero: inset video, kicker…" and "Where to stay (3 tiles)" -> the short name only
        name: clip(col(r, 'figma section') || col(r, 'section'), 120).split(/:| \(|, /)[0],
        // The whole cell and the section's file: "Urban hideaway stay (rooms)" is often called just "Rooms" in a task
        also: clip(`${col(r, 'figma section') || col(r, 'section')} ${col(r, 'file')}`, 200),
        status: /^built/i.test(r.status) ? 'built' : /^(ask|block)/i.test(r.status) ? 'ask' : /^later/i.test(r.status) ? 'later' : 'todo',
      })),
    motion: { total: motion.length, done: motion.filter((r) => /^(done|asked|won.?t)/i.test(r.status)).length },
    qa: clip(text.match(/^QA:\s*(.+)$/m)?.[1]?.replace(/, report:.*/, ''), 90),
    // Each section is checked right after it is built: its file's record then has a dated line "QA ✅ …". The last
    // such line counts (❌ is not a pass). A one-file plan has no section files: 0, and the page shows no count.
    checked: parts.filter((t) => /✅|⚠/.test((t.match(/^.*\bQA\b[^\n]*(?:✅|⚠|❌).*$/gm) || []).pop() || '')).length,
    complete: /^Status:\s*\**\s*Complete/im.test(text),
    // The file is there but its section table was not found: the page says so, never shows wrong numbers quietly.
    unread: !inventory || strayStatus,
  }
}

function readProgress() {
  const tokens = read(path.join(GUIDE, 'DESIGN-TOKENS.md'))
  const index = read(path.join(GUIDE, 'pages/INDEX.md'))
  const pages = []
  for (const t of tables(index)) {
    if (!t.head.includes('status')) continue
    for (const r of t.rows) {
      const name = col(r, 'page') || col(r, 'part')
      if (!name) continue
      const slug = (col(r, 'plan').match(/([\w-]+)\.md/) || [])[1] || ''
      pages.push({ name, path: col(r, 'web address'), group: t.group, status: clip(r.status, 60), slug, plan: slug ? readPlan(slug) : null })
    }
  }
  // The page map has no row for the header and footer: the page (index.html) shows them on every page.
  if (index) {
    const slug = 'header-footer', text = read(path.join(GUIDE, `pages/${slug}.md`))
    const status = text ? clip(plain(text.match(/^[*\s]*Status:(.+)$/im)?.[1]), 60) || 'In progress' : 'Not started'
    const plan = readPlan(slug) ?? { motion: { total: 0, done: 0 }, qa: '', checked: 0, complete: false }
    pages.push({ name: 'Header and footer', path: '', group: 'Site-wide', status, slug, plan: { ...plan, unread: false, sections: headerAndFooter(text) } })
  }
  // Files the page could not make sense of (a table an agent wrote in another shape), by name.
  const unread = pages.filter((p) => p.plan?.unread).map((p) => p.name)
  if (index && !pages.some((p) => p.group !== 'Site-wide')) unread.unshift('the page list')
  // Draft lessons waiting for /flux:learn, and every entry of the inbox. The page reads the entries
  // themselves from lessons.js (writeLessons), and loads it again when lessonsAt changes.
  const inbox = read(INBOX)
  const lessons = (inbox.match(/^### .*\bDraft\s*$/gm) || []).length
  let lessonsAt = 0
  try {
    lessonsAt = fs.statSync(INBOX).mtimeMs
  } catch {}
  return {
    unread,
    lessons,
    lessonsAll: (inbox.match(/^### /gm) || []).length,
    lessonsAt,
    ready: /^## Starter build conventions$/m.test(read(path.join(ROOT, 'CLAUDE.md'))),
    design: { done: (tokens.match(/^- \[x\]/gim) || []).length, total: (tokens.match(/^- \[[ x]\]/gim) || []).length || 5 },
    map: Boolean(index),
    pages,
  }
}

/**
 * The lessons inbox as a list, for the page. A heading is "### 2026-12-24 · build · Draft" (or
 * "### 2026-12-24 · Seen again: B-3"), and each line under it "- **Rule:** text".
 */
function readLessons(text) {
  return text.split(/^### /m).slice(1).map((block) => {
    const [head, ...lines] = block.split('\n')
    const [date = '', ...rest] = head.split('·').map((x) => x.trim())
    const fields = []
    for (const line of lines) {
      const [, label, value] = line.match(/^- \*\*(.+?):\*\*\s*(.*)$/) || []
      if (label) fields.push([label, value])
      else if (line.trim() && fields.length) fields[fields.length - 1][1] += `\n${line.trim()}` // a field that runs over several lines
      else if (line.trim()) fields.push(['', line.trim()])
    }
    return { date, agent: rest.length > 1 ? rest[0].toLowerCase() : '', status: rest.slice(rest.length > 1 ? 1 : 0).join(' · '), fields }
  })
}

function writeLessons() {
  fs.writeFileSync(`${LESSONS}.tmp`, `window.FLUX_LESSONS=${JSON.stringify(readLessons(read(INBOX)))}`)
  fs.renameSync(`${LESSONS}.tmp`, LESSONS)
}

// ---------- State file ----------

const fresh = () => ({ root: ROOT, project: path.basename(ROOT), owner: '', manager: { state: 'idle', doing: '', since: NOW, why: '' }, command: null, needs: null, agents: [], pending: [], gone: [], feed: [], page: '', openedAt: 0 })

function load() {
  try {
    const s = JSON.parse(read(STATE).slice(PREFIX.length))
    if (s.root === ROOT) return s // a folder copied from another project starts clean
  } catch {}
  return fresh()
}

/** Agents run at the same time, so their hooks do too: one writer at a time, or updates get lost. */
async function update(change) {
  const until = Date.now() + 3000
  for (;;) {
    try {
      fs.mkdirSync(LOCK)
      break
    } catch {
      try {
        if (Date.now() - fs.statSync(LOCK).mtimeMs > 5000) fs.rmdirSync(LOCK) // left by a killed hook
      } catch {}
      if (Date.now() > until) return
      await new Promise((r) => setTimeout(r, 15))
    }
  }
  try {
    const s = load()
    const before = s.progress
    const ours = change(s) !== false
    s.progress = readProgress()
    // Written before the state, so the page never asks for a newer list than the one on disk.
    if (s.progress.lessonsAt !== before?.lessonsAt || !fs.existsSync(LESSONS)) writeLessons()
    if (before) noteProgress(s, before)
    const ended = s.agents.filter((a) => a.end).slice(-40)
    s.agents = s.agents.filter((a) => !a.end || ended.includes(a)) // a running agent is never dropped
    s.feed = s.feed.slice(-80)
    if (ours) s.updated = Math.max(NOW, s.updated || 0)
    s.page_version = refreshPage()
    fs.writeFileSync(`${STATE}.tmp`, PREFIX + JSON.stringify(s))
    fs.renameSync(`${STATE}.tmp`, STATE)
  } finally {
    fs.rmdirSync(LOCK)
  }
}

/** What someone does now, plus the few steps before it, so the page can show both. */
function step(who, text) {
  if (!text || text === who.doing) return
  who.steps = [...(who.steps || []), { t: NOW, text }].slice(-30)
  who.doing = text
}

/** One line in the activity list. The same event sent twice by the chat gives one line. */
function say(s, who, text, kind = '') {
  const last = s.feed[s.feed.length - 1]
  if (last && last.who === who && last.text === text && NOW - last.t < 3000) return
  s.feed.push({ t: NOW, who, text, kind })
}

/** Sections and pages that changed in the files since the last event go into the activity list. */
function noteProgress(s, before) {
  for (const page of s.progress.pages) {
    const old = before.pages.find((p) => p.name === page.name && p.path === page.path)
    if (!old) continue
    for (const sec of page.plan?.sections ?? []) {
      const was = old.plan?.sections.find((o) => o.n === sec.n)
      if (was && was.status !== 'built' && sec.status === 'built') say(s, page.name, `${sec.name} section is built`, 'done')
    }
    if (old.status !== page.status && /^complete/i.test(page.status)) say(s, page.name, 'Page is complete', 'done')
  }
}

// ---------- Plain words for what a tool call does ----------

const VERBS = 'add|apply|ask|build|change|check|clean|clear|collect|compare|compile|confirm|convert|copy|correct|count|create|delete|download|edit|export|extract|fetch|find|fix|format|generate|get|give|inspect|install|list|load|look|make|measure|move|open|photograph|prepare|print|put|query|read|record|remove|rename|render|replace|replay|restart|restore|retest|review|run|save|scan|search|see|seed|set|shorten|show|start|stop|take|test|try|update|validate|verify|view|wait|write'
const VERB = new RegExp(`^(${VERBS})\\b`, 'i')
const NEXT_VERB = new RegExp(`(, (and |then )?| and then | then | and (?!(build|change|copy|list|look|query|record|set|shorten|show|start|test|update|view)\\b))(${VERBS})\\b.*$`, 'i')
/** "Read the plan and check the types" -> "Reading the plan": every step reads the same way. */
function ongoing(text) {
  const verb = text.match(VERB)?.[0]
  if (!verb) return text
  const stem = /^(format|get|put|run|set|stop|scan)$/i.test(verb) ? verb + verb.slice(-1) : /[^e]e$/i.test(verb) ? verb.slice(0, -1) : verb
  return `${stem.charAt(0).toUpperCase()}${stem.slice(1)}ing${text.slice(verb.length).replace(NEXT_VERB, '')}`
}

/** What a file is to the reader: the kit's own files by what they hold, code files by name. */
function fileName(full) {
  const file = path.basename(full)
  if (/\/pages\/INDEX\.md$/.test(full)) return 'the page list'
  if (/\/pages\/BLOCKS\.md$/.test(full)) return 'the block list'
  if (/\/pages\/[\w-]+\.md$/.test(full)) return `the ${file.slice(0, -3).replace('header-footer', 'header and footer').replace(/-/g, ' ')} plan`
  if (/\/pages\/qa\/[^/]+\.md$/.test(full)) return 'the QA report'
  // One section's file of a plan in parts: pages/home/03-rooms.md -> "the home plan (rooms)"
  const part = full.match(/\/pages\/([\w-]+)\/(?:\d+-)?([\w-]+)\.md$/)
  if (part) return `the ${part[1].replace('header-footer', 'header and footer').replace(/-/g, ' ')} plan (${part[2].replace(/-/g, ' ')})`
  if (file === 'DESIGN-TOKENS.md') return 'the design settings'
  if (file === 'SKILL.md' || /\/guide\/[\w-]+\.md$/.test(full)) return 'the build guide'
  return file
}

function doing(tool, input = {}) {
  const file = String(input.file_path ?? '')
  if (/^(Edit|Write|Read)$/.test(tool) && !inProject(file) && fileName(file) !== 'the build guide') return ''
  if (/figma/i.test(tool)) return /screenshot/.test(tool) ? 'Taking pictures of the Figma design' : 'Reading the Figma design'
  if (/claude-in-chrome|Browser/.test(tool)) return 'Looking at the site in the browser'
  if (tool === 'Edit' || tool === 'Write') return `Editing ${fileName(file)}`
  if (tool === 'Read') return /\.(png|jpe?g|webp|gif)$/i.test(file) ? 'Looking at a screenshot' : `Reading ${fileName(file)}`
  if (tool === 'Agent') return `Starting ${nameOf(input.subagent_type)}`.replace('Helper agent', 'a helper')
  if (tool === 'SendMessage') return 'Sending an answer to an agent'
  if (tool === 'Skill') return 'Reading the instructions'
  if (/^Web(Search|Fetch)$/.test(tool)) return 'Looking something up online'
  if (/^(Grep|Glob)$/.test(tool)) return 'Searching the code'
  if (tool === 'Bash') {
    const c = String(input.command ?? '')
    if (/visual:shoot/.test(c)) return 'Taking screenshots of the site'
    if (/motion:probe/.test(c)) return 'Measuring an animation'
    if (/figma:compare/.test(c)) return 'Comparing the numbers with Figma'
    if (/code:rules/.test(c)) return 'Checking the code rules'
    if (/setup-project\.sh/.test(c)) return 'Preparing the project'
    if (/migrate/.test(c)) return 'Updating the database'
    if (/\bseed\b/.test(c)) return 'Adding content to the page'
    if (/\b(lint|tsc|check:|pnpm fix)/.test(c)) return 'Checking the code'
    return clip(ongoing(clip(input.description, 200)), 90) || 'Running a command' // the description, never the command
  }
  return ''
}

// ---------- Hook events ----------

/** The kit command this event starts, if it does. */
function commandOf(e) {
  const name = e.hook_event_name === 'UserPromptExpansion' ? e.command_name : e.hook_event_name === 'PreToolUse' && e.tool_name === 'Skill' ? e.tool_input?.skill : ''
  return String(name ?? '').match(KIT_COMMANDS)?.[1] || ''
}

/** A file of this site. The live page's own files and Claude's settings are not. */
function inProject(file) {
  const rel = path.relative(ROOT, String(file ?? ''))
  return Boolean(file) && !rel.startsWith('..') && !path.isAbsolute(rel) && !/^(\.claude|docs\/build-kit\/live)(\/|$)/.test(rel)
}

/**
 * Does this step show that the message is about building the site? Only changes to the site, its design,
 * its plans, its agents and its own commands count. A question, or work on something else, does not.
 */
function isSiteWork(s, e) {
  const { tool_name: tool, tool_input: input = {} } = e
  if (commandOf(e) || /figma/i.test(tool)) return true
  if (tool === 'Agent') return Boolean(NAMES[bare(input.subagent_type)])
  if (tool === 'SendMessage') return s.agents.some((a) => NAMES[a.type] && a.id === input.to)
  if (tool === 'Edit' || tool === 'Write') return inProject(input.file_path)
  if (tool === 'Read') return inProject(input.file_path) && !path.relative(GUIDE, input.file_path).startsWith('..')
  // The project's own commands (site, screenshots, database, checks), not a text that only mentions one
  return tool === 'Bash' && /(^|[;&|\n(])\s*pnpm\s/.test(String(input.command ?? '').split('<<')[0])
}

/**
 * The job Claude Code itself saved for an agent when it started (a small file named after the agent's ID),
 * or ''. Two agents of the same kind started in the same second can only be told apart by this: their
 * hooks arrive in any order, so "the first one waiting" may be the other agent's job.
 */
function savedJob(e) {
  const id = String(e.agent_id ?? '')
  if (!/^[\w-]+$/.test(id)) return ''
  const session = String(e.transcript_path ?? ''), own = String(e.agent_transcript_path ?? '')
  const folders = [session && path.join(session.replace(/\.jsonl$/, ''), 'subagents'), own && path.dirname(own), session && path.dirname(session)]
  for (const folder of folders.filter(Boolean)) {
    try {
      const job = JSON.parse(fs.readFileSync(path.join(folder, `agent-${id}.meta.json`), 'utf8')).description
      if (job) return clip(job, 80)
    } catch {}
  }
  return ''
}

/** Returns false for an event that is not about building the site. */
function handle(s, e) {
  // The hooks run in every chat of this project. Only the chat that typed a kit command last is the
  // manager; without this, a question in any other chat would show here as the manager's.
  // A state file from an older kit has no owner yet: take the chat of the last kit agent.
  s.owner ??= s.agents.filter((a) => NAMES[a.type]).pop()?.session || ''
  if (commandOf(e)) s.owner = e.session_id
  // In a new project the command is typed before this folder exists, so its event never arrives here and
  // nobody is the manager yet. The first chat that works on the site (or starts a kit agent) becomes it.
  const kitWork = (e.hook_event_name === 'PreToolUse' && isSiteWork(s, e)) || (e.hook_event_name === 'SubagentStart' && NAMES[bare(e.agent_type)])
  if (!s.owner && kitWork) s.owner = e.session_id
  if (s.owner !== e.session_id) return false

  const main = !e.agent_id
  const agent = e.agent_id && s.agents.find((a) => a.id === e.agent_id)
  const mine = (a) => a.session === e.session_id && !a.end
  // A job given by the order of the hooks may belong to the agent started beside it: put it right as soon
  // as Claude Code's own note for this agent can be read.
  if (agent && !agent.sure) {
    const job = savedJob(e)
    if (job) Object.assign(agent, { job, sure: true })
  }
  // why: the reason the manager is idle ('done' its message ended, 'paused' the work was stopped,
  // 'closed' the chat ended), so the page can say why nothing runs and what to do next.
  const manager = (state, text = '', why = '') => {
    if (s.manager.state !== state) s.manager.since = NOW
    s.manager = { ...s.manager, state, session: e.session_id, why: state === 'idle' ? why : '' }
    if (text) step(s.manager, text)
    else s.manager.doing = ''
  }
  const command = (args) => {
    const cmd = commandOf(e)
    if (!cmd) return
    // Only a page or section name is kept; a Figma link stays out of the file.
    const target = /https?:/.test(args ?? '') ? '' : clip(args, 60)
    s.command = { name: cmd, args: target, start: NOW }
    const wanted = target.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '')
    const hit = wanted && s.progress?.pages.find((p) => [p.name, p.path].some((v) => v.toLowerCase().replace(/[^a-z0-9]+/g, '') === wanted))
    if (hit) Object.assign(s, { page: hit.name, pageAt: NOW })
    say(s, 'You', `Typed /flux:${cmd}${target ? ` ${target}` : ''}`, 'start')
  }
  // result: 'done', 'question', or 'stopped' (cut off: the chat sent no event that the agent itself ended).
  const finish = (a, result) => {
    a.end = NOW
    if (s.needs?.agent === a.id) s.needs = null // its permission question is over too
    a.doing = ''
    a.result = a.result || result
    if (!a.by && NAMES[a.type]) s.report = true // the manager tells you about it next
    // "Starting the Build agent" is over: the manager now has its report. Not while other agents still run.
    if (!a.by && NAMES[a.type] && a.result !== 'stopped' && s.manager.state === 'working' && !s.agents.some((b) => !b.end && !b.by && b.session === a.session)) step(s.manager, `Reading ${a.name}'s report`)
    say(s, a.name, `${{ question: 'Has a question', stopped: 'Stopped' }[a.result] || 'Finished'}${taskOf(a)}`, { question: 'ask', stopped: 'stop' }[a.result] || 'done')
  }
  /** Work that was cut off (you pressed Esc, or the chat closed): its agents stop too. Background agents go on. */
  const cut = (all) => s.agents.filter((a) => mine(a) && (all || !a.bg)).forEach((a) => finish(a, 'stopped'))
  // Any new step by the one who asked means the question was answered.
  const answered = () => {
    if (s.needs && (s.needs.agent || '') === (e.agent_id || '')) s.needs = null
  }

  // The same chat is also used for other things, so each message counts only from its first step that is
  // about the site (s.turn). Until then nothing changes here, and an open question stays open.
  const begin = () => {
    s.turn = true
    s.began = NOW
    if (!s.needs?.agent) s.needs = null
    s.manager = { ...s.manager, steps: [], since: NOW, before: null }
  }
  // A step of a message that is not about building the site (you asked for a small fix or a look at something):
  // the manager is busy all the same, so the page says so and never shows "Paused" while it works. Nothing
  // else changes: an open question stays open, and the end of the message puts back what was there (rest).
  const aside = () => {
    if (s.manager.state !== 'working') s.manager.before = { state: s.manager.state, why: s.manager.why || '' }
    manager('working', doing(e.tool_name, e.tool_input ?? {}) || s.manager.doing || 'Working')
  }
  // Also after you interrupted a message: that sends no event. Agents that still run keep the work going.
  const rest = () => {
    if (s.manager.state !== 'working') return false
    const before = s.manager.before
    s.manager.before = null
    if (s.agents.some(mine)) manager('working', 'Waiting for agents')
    else if (before) manager(before.state, '', before.why) // it was only busy with something else: as it was
    else manager('idle', '', 'paused')
    return false
  }
  const event = e.hook_event_name
  if (event === 'UserPromptExpansion') {
    if (!commandOf(e)) return false
    begin()
  } else if (event === 'UserPromptSubmit') {
    // A typed command sends both events, in any order. An agent's report is not a message from you.
    if ((s.command && NOW - s.command.start < 3000) || /<task-notification/.test(e.prompt ?? '')) return false
    s.turn = false
    s.talking = true
    return rest()
  } else if (event === 'PreToolUse' || event === 'PostToolUse' || event === 'Notification') {
    // Hooks run side by side, so a step can arrive after the event that ended its message: it is too late to count.
    if (main && event === 'PreToolUse' && NOW <= (s.manager.ended || 0)) return false
    if (main && !s.turn && event === 'PreToolUse' && isSiteWork(s, e)) begin()
    if (main && !s.turn) {
      if (event === 'PreToolUse') return aside()
      // You stopped that message (Esc sends no other event)
      return event === 'Notification' && e.notification_type === 'idle_prompt' && s.manager.before ? rest() : false
    }
    if (!main && !agent) return false
  } else if (event === 'SubagentStart') {
    const type = bare(e.agent_type)
    if (!s.turn && !agent && !NAMES[type] && !s.pending.some((p) => p.type === type)) return false
  }
  /** At the end of a message: was it about the site? Passing on an agent's report is, even without any step. */
  const ours = () => {
    const yes = s.turn || (s.report && !s.talking)
    s.turn = s.talking = false
    if (yes) s.report = false
    return yes
  }

  switch (e.hook_event_name) {
    case 'UserPromptExpansion':
      command(e.command_args)
      manager('working', 'Starting')
      break
    case 'PreToolUse': {
      const input = e.tool_input ?? {}
      answered()
      if (e.tool_name === 'Agent') {
        const ask = { type: bare(input.subagent_type), job: clip(input.description, 80), by: e.agent_id || '', bg: Boolean(input.run_in_background), t: NOW }
        // Hooks run at the same time, so the agent may already be in the list without its job.
        const early = s.agents.find((a) => !a.job && a.type === ask.type && Math.abs(NOW - a.start) < 5000)
        if (early) Object.assign(early, { job: ask.job, by: ask.by, bg: ask.bg })
        else s.pending.push(ask)
        s.pending = s.pending.filter((p) => NOW - p.t < 120000)
      }
      if (e.tool_name === 'SendMessage' && main) {
        // A continued agent may get a new task ("Home: Events check" after "Home: Hero check"). The manager names it
        // in the summary, or in the first line of the message. Only a task of the same page counts, so an answer
        // that happens to hold a colon ("Answer: use the phone colour") never becomes a task.
        const to = s.agents.find((a) => NAMES[a.type] && a.id === input.to) || s.agents.findLast((a) => NAMES[a.type] && a.job && a.job === input.to)
        const page = to?.job?.match(/^([^:]+): /)?.[1].toLowerCase()
        const next = [input.summary, String(input.message ?? '').split('\n')[0]].map((t) => clip(String(t ?? '').replace(/^(job|task):\s*/i, ''), 80)).find((t) => page && t.toLowerCase().startsWith(`${page}: `) && t.length > page.length + 2)
        if (next) Object.assign(to, { job: next, jobT: NOW })
      }
      if (e.tool_name === 'Skill') command(input.args)
      if (e.tool_name === 'AskUserQuestion') {
        s.needs = { t: NOW, agent: '', text: clip((input.questions ?? []).map((q) => q.question).join(' '), 320) }
        say(s, MANAGER, 'Asked you a question', 'ask')
        manager('waiting')
        break
      }
      if (e.tool_name === 'SubagentHandback' && agent) {
        agent.result = /^STATUS:\s*(blocked|question)/im.test(input.message ?? '') ? 'question' : 'done'
        break
      }
      const text = doing(e.tool_name, input)
      if (main) manager('working', text || s.manager.doing)
      else if (agent) {
        // An agent the page had given up on (cut off with its message) shows it still works: bring it back.
        if (agent.end && agent.result === 'stopped' && NOW > agent.end) Object.assign(agent, { end: 0, result: '' })
        if (!agent.end) {
          agent.seen = NOW
          step(agent, text)
        }
      }
      break
    }
    case 'PostToolUse': // only after AskUserQuestion
      s.needs = null
      manager('working', 'Reading your answer')
      break
    case 'SubagentStart': {
      if (!e.agent_type) break
      const type = bare(e.agent_type)
      if (agent) {
        if (!agent.end || NOW <= agent.end) break // the same event twice, or one that arrived late
        // Continued with an answer: same agent, same job. A QA agent that had finished is continued for the next
        // section: when its new task has not arrived (see SendMessage above), show the page, never the old section.
        if (agent.type === 'qa-agent' && agent.result === 'done' && NOW - (agent.jobT || 0) > 15000) agent.job = agent.job.replace(/: .*$/, ': check')
        say(s, agent.name, `Continued${taskOf(agent)}`, 'start')
        Object.assign(agent, { start: NOW, seen: NOW, end: 0, result: '', doing: 'Continuing with your answer' })
        break
      }
      const known = savedJob(e)
      const fits = (p) => p.type === type || !p.type
      let i = known ? s.pending.findIndex((p) => fits(p) && p.job === known) : -1
      if (i < 0) i = s.pending.findIndex(fits)
      const from = i < 0 ? {} : s.pending.splice(i, 1)[0]
      const a = { id: e.agent_id, type, name: nameOf(type), job: known || from.job || '', sure: Boolean(known), by: from.by || '', bg: Boolean(from.bg), session: e.session_id, start: NOW, seen: NOW, end: 0, doing: 'Getting ready', result: '' }
      s.agents.push(a)
      say(s, a.name, `Started${taskOf(a)}`, 'start')
      // Its end arrived before its start (hooks run side by side): it is over already.
      const gone = (s.gone || []).find((g) => g.id === a.id && g.t >= NOW)
      if (gone) finish(a, gone.result)
      break
    }
    case 'SubagentStop': {
      const result = /^STATUS:\s*(blocked|question)/im.test(e.last_assistant_message ?? '') ? 'question' : 'done'
      if (!agent) {
        // A helper of other work, or an agent whose start has not arrived yet: remembered for that case.
        if (e.agent_id) s.gone = [...(s.gone || []), { id: e.agent_id, t: NOW, result }].slice(-20)
        return false
      }
      // An agent that pauses while its own checkers run is not finished yet.
      if (s.agents.some((a) => a.by === agent.id && !a.end)) agent.doing = 'Waiting for its checkers'
      else if (!agent.end) finish(agent, result)
      else if (agent.result === 'stopped') agent.result = result // it was cut off first, then ended by itself after all
      break
    }
    case 'Notification':
      if (e.notification_type === 'idle_prompt') {
        // The chat waits for a message, but no event ended this one: you stopped it (Esc sends nothing).
        if (s.manager.state !== 'working' || s.needs) return false
        cut(false)
        s.turn = false
        if (s.agents.some(mine)) manager('working', 'Waiting for agents')
        else {
          s.command = null
          say(s, MANAGER, 'Work paused', 'stop')
          manager('idle', '', 'paused')
        }
        break
      }
      s.needs = { t: NOW, agent: e.agent_id || '', kind: 'permission', text: 'A step needs your permission. Allow or refuse it in the chat.' }
      say(s, agent?.name || MANAGER, 'Needs your permission', 'ask')
      break
    case 'Stop': {
      s.manager.ended = NOW
      // Agents still running in the background are listed; any other one ended with this turn.
      if (!(e.background_tasks ?? []).some((b) => b.type === 'subagent')) s.agents.filter(mine).forEach((a) => finish(a, 'done'))
      if (!ours()) return rest()
      // The question is not always the very last paragraph, so look through the last few. Only a paragraph
      // that ends with a question counts: "Want details? See the report." asks nothing.
      const last = plain(e.last_assistant_message).trim().split(/\n\s*\n/).slice(-4).filter((p) => /\?[\s"'”’)\]]*$/.test(p)).pop() || ''
      const busy = s.agents.some(mine)
      // The command is over with this turn. Keeping it would label the next, unrelated work with it.
      if (!busy) s.command = null
      // An agent handed a question back in this message and nothing went on after it: the manager passed it
      // on to you, with or without a question mark.
      const asker = s.agents.filter((a) => a.session === e.session_id && a.end && !a.by && NAMES[a.type]).sort((a, b) => a.end - b.end).pop()
      const open = asker?.result === 'question' && asker.end >= (s.began || 0)
      s.needs = busy ? null : last.includes('?') ? { t: NOW, agent: '', text: clip(last, 320) } : open ? { t: NOW, agent: '', text: `${asker.name} has a question for you. It is in the chat.` } : null
      if (s.needs) say(s, MANAGER, 'Asked you a question', 'ask')
      manager(s.needs ? 'waiting' : busy ? 'working' : 'idle', busy ? 'Waiting for agents' : '', 'done')
      break
    }
    case 'StopFailure':
      s.manager.ended = NOW
      cut(false) // the error ended the agents this message was waiting for; background ones go on
      if (!ours()) return rest()
      s.needs = { t: NOW, agent: '', kind: 'stopped', why: e.error === 'rate_limit' ? 'limit' : 'error', text: e.error === 'rate_limit' ? 'The usage limit is reached. Type “continue” in the chat when it resets.' : 'An error stopped the work. Type “continue” in the chat to try again.' }
      say(s, MANAGER, e.error === 'rate_limit' ? 'Stopped: usage limit reached' : 'Stopped by an error', 'ask')
      manager('waiting')
      break
    case 'SessionEnd': {
      s.manager.ended = NOW
      const busy = s.manager.state === 'working' || s.agents.some(mine)
      cut(true)
      s.turn = false
      s.command = null
      // A question that still waits for you stays: the next chat asks it again.
      if (s.manager.session === e.session_id && !(s.needs && !s.needs.kind)) {
        s.needs = null
        if (busy) say(s, MANAGER, 'Work paused: the chat was closed', 'stop')
        manager('idle', '', busy ? 'closed' : s.manager.why || 'done')
      }
      break
    }
  }
}

// ---------- Run ----------

const PAGE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.html')

/** Keeps the project's copy of the page equal to the kit's. An open page reloads when this changes. */
function refreshPage() {
  const ours = path.join(LIVE, 'index.html')
  const kit = read(PAGE)
  if (kit && kit !== read(ours)) fs.writeFileSync(ours, kit)
  return fs.statSync(PAGE).mtimeMs
}

function init() {
  fs.mkdirSync(LIVE, { recursive: true })
  // Same file setup-project.sh writes: the whole folder stays out of git.
  const ignore = path.join(GUIDE, '.gitignore')
  if (!/^\*$/m.test(read(ignore))) fs.writeFileSync(ignore, '# Local only: keeps this folder (and this file) out of git. Written by /flux:setup.\n*\n')
  refreshPage()
}

const [mode, flag] = process.argv.slice(2)
// Before 1.5.0 the folder was docs/build-guide/. Making docs/build-kit/ beside it would hide the client's plans.
if (mode && !fs.existsSync(GUIDE) && fs.existsSync(path.join(ROOT, 'docs/build-guide'))) {
  console.log("STOP: this project's plans are still in docs/build-guide/, the folder's old name. Do nothing else first: tell the user to run /flux:update, which moves them to docs/build-kit/.")
  process.exit(1)
}
if (mode === 'init' || mode === 'open') {
  init()
  let show = mode === 'open'
  await update((s) => {
    if (flag === '--once' && NOW - s.openedAt < 12 * 3600e3) show = false
    if (show) s.openedAt = NOW
  })
  const page = path.join(LIVE, 'index.html')
  if (show) {
    const [cmd, args] = process.platform === 'darwin' ? ['open', [page]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', page]] : ['xdg-open', [page]]
    spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref()
  }
  if (mode === 'open') console.log(`Live page: ${page}`)
} else if (fs.existsSync(LIVE)) {
  // A problem here must never disturb the build, so errors stay silent.
  try {
    const event = JSON.parse(fs.readFileSync(0, 'utf8'))
    await update((s) => handle(s, event))
  } catch {}
}
