// The live page: shows in the browser what the manager (main chat) and each agent are doing.
//
//   node live.mjs              one hook event on stdin (hooks/hooks.json calls this)
//   node live.mjs init         make docs/build-guide/live/ in the project; this switches it on
//   node live.mjs open [--once]  init, then open the page (--once: not if opened in the last 12h)
//
// It writes docs/build-guide/live/state.js, which the page (index.html beside it) reloads every
// 1.5 seconds. No server and no network: everything stays on this computer. Commands, prompts and
// file contents are never saved, only plain words such as "Editing Hero.tsx".
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const NOW = Date.now()
const ROOT = process.env.CLAUDE_PROJECT_DIR || process.cwd()
const GUIDE = path.join(ROOT, 'docs/build-guide')
const LIVE = path.join(GUIDE, 'live')
const STATE = path.join(LIVE, 'state.js')
const LOCK = path.join(LIVE, '.lock')
const PREFIX = 'window.FLUX_STATE='
const KIT_COMMANDS = /^(start|setup|setup-project|setup-design|build-page|build-section|fix-section|fix-animation|qa)$/

const NAMES = {
  'setup-agent': 'Setup agent',
  'section-builder': 'Section builder',
  'animation-agent': 'Animation agent',
  'qa-agent': 'QA agent',
  'qa-motion-checker': 'Motion checker',
  'qa-design-checker': 'Design checker',
  'qa-code-checker': 'Code checker',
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
    .replace(/[*_`#>]/g, '')
const bare = (type) => String(type ?? '').replace(/^.*:/, '') // flux:section-builder -> section-builder
const nameOf = (type) => NAMES[bare(type)] || 'Helper'

// ---------- What is built: read from the kit's own files, never from what an agent says ----------

const cells = (line) =>
  line
    .split(/(?<!\\)\|/)
    .slice(1, -1)
    .map((c) => plain(c).trim())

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
      table.rows.push(Object.fromEntries(table.head.map((h, i) => [h, c[i] ?? ''])))
    }
  }
  return found
}

const col = (row, start) => row[Object.keys(row).find((k) => k.startsWith(start))] ?? ''

function readPlan(slug) {
  const text = read(path.join(GUIDE, 'pages', `${slug}.md`))
  if (!text) return null
  const all = tables(text)
  const inventory = all.find((t) => t.head.some((h) => /section/.test(h)) && t.head.includes('status'))
  const notes = all.find((t) => t.head.includes('phase') && t.head.includes('status'))
  // plain() drops the "#" heading, so the number column is keyed ''.
  const motion = (notes?.rows ?? []).filter((r) => /animation/i.test(r.phase))
  return {
    sections: (inventory?.rows ?? [])
      .filter((r) => /^\d/.test(r[''] ?? ''))
      .map((r) => ({
        n: r[''],
        // "Hero: inset video, kicker…" and "Where to stay (3 tiles)" -> the short name only
        name: clip(col(r, 'figma section') || col(r, 'section'), 120).split(/:| \(|, /)[0],
        status: /^built/i.test(r.status) ? 'built' : /^(ask|block)/i.test(r.status) ? 'ask' : /^later/i.test(r.status) ? 'later' : 'todo',
      })),
    motion: { total: motion.length, done: motion.filter((r) => /^(done|asked|won.?t)/i.test(r.status)).length },
    qa: clip(text.match(/^QA:\s*(.+)$/m)?.[1]?.replace(/, report:.*/, ''), 90),
    complete: /^Status:\s*\**\s*Complete/im.test(text),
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
  return {
    ready: /^## Starter build conventions$/m.test(read(path.join(ROOT, 'CLAUDE.md'))),
    design: { done: (tokens.match(/^- \[x\]/gim) || []).length, total: (tokens.match(/^- \[[ x]\]/gim) || []).length || 5 },
    map: Boolean(index),
    pages,
  }
}

// ---------- State file ----------

const fresh = () => ({ root: ROOT, project: path.basename(ROOT), manager: { state: 'idle', doing: '', since: NOW }, command: null, needs: null, agents: [], pending: [], feed: [], plans: {}, page: '', openedAt: 0 })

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
    change(s)
    s.progress = readProgress()
    if (before) noteProgress(s, before)
    const ended = s.agents.filter((a) => a.end).slice(-40)
    s.agents = s.agents.filter((a) => !a.end || ended.includes(a)) // a running agent is never dropped
    s.feed = s.feed.slice(-80)
    s.updated = Math.max(NOW, s.updated || 0)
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
  who.steps = [...(who.steps || []), { t: NOW, text }].slice(-5)
  who.doing = text
}

/**
 * Keeps how a page was planned. The manager's own steps start again with every message, so without
 * this the Plan box would be empty once the sections are being built. Planning starts with the first
 * edit of the page's plan file and ends when one of the kit's agents starts.
 */
function notePlan(s, tool, input) {
  s.plans ??= {} // a state file from an older kit has none
  const open = Object.values(s.plans).find((p) => !p.end)
  if (open) {
    if (tool !== 'Agent') step(open, s.manager.doing)
    return
  }
  const file = /^(Edit|Write)$/.test(tool) && path.relative(path.join(GUIDE, 'pages'), String(input.file_path ?? ''))
  const slug = file && /^[\w-]+\.md$/.test(file) && !/^(INDEX|BLOCKS)\.md$/.test(file) ? file.slice(0, -3) : ''
  const page = slug && s.progress?.pages.find((p) => p.slug === slug)
  // Later edits only tick off what is built, so they are not planning.
  if (!slug || s.plans[slug] || page?.plan?.sections.some((x) => x.status === 'built') || /^(built|complete)/i.test(page?.status ?? '')) return
  s.plans[slug] = { start: s.manager.since, end: 0, doing: s.manager.doing, steps: [...(s.manager.steps || [])] }
}

const say = (s, who, text, kind = '') => s.feed.push({ t: NOW, who, text, kind })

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

function doing(tool, input = {}) {
  const file = path.basename(String(input.file_path ?? ''))
  if (/figma/i.test(tool)) return /screenshot/.test(tool) ? 'Taking pictures of the Figma design' : 'Reading the Figma design'
  if (/claude-in-chrome|Browser/.test(tool)) return 'Looking at the site in the browser'
  if (tool === 'Edit' || tool === 'Write') return `Editing ${file}`
  if (tool === 'Read') return `Reading ${file}`
  if (tool === 'Agent') return `Starting: ${clip(input.description, 70)}`
  if (tool === 'SendMessage') return 'Passing on an answer'
  if (tool === 'Skill') return `Loading ${bare(input.skill)}`
  if (tool === 'Bash') {
    const c = String(input.command ?? '')
    if (/visual:shoot/.test(c)) return 'Taking screenshots of the site'
    if (/motion:probe/.test(c)) return 'Measuring an animation'
    if (/setup-project\.sh/.test(c)) return 'Preparing the project'
    if (/migrate/.test(c)) return 'Updating the database'
    if (/\bseed\b/.test(c)) return 'Adding content to the page'
    if (/\b(lint|tsc|check:|pnpm fix)/.test(c)) return 'Checking the code'
    return clip(input.description, 90) || 'Running a command' // the description, never the command
  }
  return ''
}

// ---------- Hook events ----------

function handle(s, e) {
  const main = !e.agent_id
  const agent = e.agent_id && s.agents.find((a) => a.id === e.agent_id)
  const mine = (a) => a.session === e.session_id && !a.end
  const manager = (state, text = '') => {
    if (s.manager.state !== state) s.manager.since = NOW
    s.manager = { ...s.manager, state, session: e.session_id }
    if (text) step(s.manager, text)
    else s.manager.doing = ''
  }
  const command = (name, args) => {
    const cmd = bare(name)
    if (!KIT_COMMANDS.test(cmd)) return
    // Only a page or section name is kept; a Figma link stays out of the file.
    const target = /https?:/.test(args ?? '') ? '' : clip(args, 60)
    s.command = { name: cmd, args: target, start: NOW }
    const wanted = target.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '')
    const hit = wanted && s.progress?.pages.find((p) => [p.name, p.path].some((v) => v.toLowerCase().replace(/[^a-z0-9]+/g, '') === wanted))
    if (hit) s.page = hit.name
    say(s, 'You', `Typed /flux:${cmd}${target ? ` ${target}` : ''}`, 'start')
  }
  const finish = (a, result) => {
    a.end = NOW
    a.doing = ''
    a.result = a.result || result
    say(s, a.name, `${a.result === 'question' ? 'Stopped with a question' : 'Finished'}${a.job ? ` (${a.job})` : ''}`, a.result === 'question' ? 'ask' : 'done')
  }
  // Any new step by the one who asked means the question was answered.
  const answered = () => {
    if (s.needs && (s.needs.agent || '') === (e.agent_id || '')) s.needs = null
  }

  switch (e.hook_event_name) {
    case 'UserPromptSubmit':
      s.needs = null
      s.manager.steps = []
      manager('working', 'Reading your message')
      break
    case 'UserPromptExpansion':
      s.needs = null
      s.manager.steps = []
      command(e.command_name, e.command_args)
      manager('working', 'Starting')
      break
    case 'PreToolUse': {
      const input = e.tool_input ?? {}
      answered()
      if (e.tool_name === 'Agent') {
        const ask = { type: bare(input.subagent_type), job: clip(input.description, 80), by: e.agent_id || '', t: NOW }
        // Hooks run at the same time, so the agent may already be in the list without its job.
        const early = s.agents.find((a) => !a.job && a.type === ask.type && Math.abs(NOW - a.start) < 5000)
        if (early) Object.assign(early, { job: ask.job, by: ask.by })
        else s.pending.push(ask)
        s.pending = s.pending.filter((p) => NOW - p.t < 120000)
      }
      if (e.tool_name === 'Skill') command(input.skill, input.args)
      if (e.tool_name === 'AskUserQuestion') {
        s.needs = { t: NOW, agent: '', text: clip((input.questions ?? []).map((q) => q.question).join(' '), 320) }
        say(s, 'Manager', 'Asked you a question', 'ask')
        manager('waiting')
        break
      }
      if (e.tool_name === 'SubagentHandback' && agent) {
        agent.result = /^STATUS:\s*(blocked|question)/im.test(input.message ?? '') ? 'question' : 'done'
        break
      }
      const text = doing(e.tool_name, input)
      if (main) {
        manager('working', text || s.manager.doing)
        notePlan(s, e.tool_name, input)
      }
      else if (agent && !agent.end) step(agent, text)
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
        // Continued with an answer: same agent, same job.
        if (agent.end) say(s, agent.name, `Carries on${agent.job ? ` (${agent.job})` : ''}`, 'start')
        Object.assign(agent, { start: agent.end ? NOW : agent.start, end: 0, result: '', doing: 'Carrying on' })
        break
      }
      const i = s.pending.findIndex((p) => p.type === type || !p.type)
      const from = i < 0 ? {} : s.pending.splice(i, 1)[0]
      const a = { id: e.agent_id, type, name: nameOf(type), job: from.job || '', by: from.by || '', session: e.session_id, start: NOW, end: 0, doing: 'Getting ready', result: '' }
      s.agents.push(a)
      if (NAMES[type]) for (const p of Object.values(s.plans ?? {})) if (!p.end) p.end = NOW
      say(s, a.name, `Started${a.job ? ` (${a.job})` : ''}`, 'start')
      break
    }
    case 'SubagentStop':
      // An agent that pauses while its own checkers run is not finished yet.
      if (agent && s.agents.some((a) => a.by === agent.id && !a.end)) agent.doing = 'Waiting for its checkers'
      else if (agent && !agent.end) finish(agent, /^STATUS:\s*(blocked|question)/im.test(e.last_assistant_message ?? '') ? 'question' : 'done')
      break
    case 'Notification':
      s.needs = { t: NOW, agent: e.agent_id || '', text: 'Claude needs your permission for a step. Look at the chat.' }
      say(s, 'Manager', 'Needs your permission', 'ask')
      break
    case 'Stop': {
      // Agents still running in the background are listed; any other one ended with this turn.
      if (!(e.background_tasks ?? []).some((b) => b.type === 'subagent')) s.agents.filter(mine).forEach((a) => finish(a, 'done'))
      // The question is not always the very last line, so look through the last few paragraphs.
      const last = plain(e.last_assistant_message).trim().split(/\n\s*\n/).slice(-4).filter((p) => p.includes('?')).pop() || ''
      const busy = s.agents.some(mine)
      // The command is over with this turn. Keeping it would label the next, unrelated work with it.
      if (!busy) s.command = null
      s.needs = last.includes('?') && !busy ? { t: NOW, agent: '', text: clip(last, 320) } : null
      if (s.needs) say(s, 'Manager', 'Asked you a question', 'ask')
      manager(s.needs ? 'waiting' : busy ? 'working' : 'idle', busy ? 'Waiting for the agents' : '')
      break
    }
    case 'StopFailure':
      s.needs = { t: NOW, agent: '', text: e.error === 'rate_limit' ? 'Claude reached its usage limit and stopped.' : 'Claude stopped because of an error. Look at the chat.' }
      say(s, 'Manager', 'Stopped by an error', 'ask')
      manager('waiting')
      break
    case 'SessionEnd':
      s.agents.filter(mine).forEach((a) => finish(a, 'done'))
      if (s.manager.session === e.session_id) {
        s.needs = null
        manager('idle')
      }
      break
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
  if (!/^\*$/m.test(read(ignore))) fs.writeFileSync(ignore, '# Local only: keeps this folder (and this file) out of git. Written by /flux:setup-project.\n*\n')
  refreshPage()
}

const [mode, flag] = process.argv.slice(2)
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
