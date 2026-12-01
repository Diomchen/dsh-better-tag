/**
 * Activity roll-up for the overview's 活动 tab.
 *
 * Two sources, two budgets:
 *
 * - the session **projection cache** (plain JSON, milliseconds) answers "what did
 *   it cost": token buckets, turns, last prompt time, title, cwd;
 * - the session **logs** answer "when was it busy", which no projection stores.
 *   They are read through the Host's own `sessionPersistence` service: this
 *   package never decodes the on-disk container (zstd frames, JSONL framing)
 *   and never ships a decoder. It does read event kinds and their timestamps
 *   through that service's public shape.
 *
 * Everything lands in one small JSON document under the plugin's storage dir.
 * A later pass only reads the events appended since the previous pass, keyed by
 * each session's last seen seq, so the steady-state cost is a handful of reads.
 */

import fs from 'node:fs/promises'
import path from 'node:path'

const DAY = 86_400_000
/** Keep this much history; the UI's widest preset is "全部". */
const KEEP_DAYS = 400
/** Guard against a runaway scan if a backend hands back an endless stream. */
const MAX_READ = 200_000

function emptyDoc () {
  return { version: 1, generatedAt: 0, sessions: {}, days: {}, hours: Array.from({ length: 7 }, () => new Array(24).fill(0)), projectDays: {} }
}

function normalizeDoc (parsed) {
  const doc = emptyDoc()
  if (parsed === null || typeof parsed !== 'object') return doc
  if (Number.isFinite(parsed.generatedAt)) doc.generatedAt = parsed.generatedAt
  if (parsed.sessions !== null && typeof parsed.sessions === 'object') doc.sessions = parsed.sessions
  if (parsed.days !== null && typeof parsed.days === 'object') doc.days = parsed.days
  if (Array.isArray(parsed.hours) && parsed.hours.length === 7) {
    doc.hours = parsed.hours.map(row => Array.isArray(row) ? row.slice(0, 24).map(n => Number(n) || 0) : new Array(24).fill(0))
  }
  if (parsed.projectDays !== null && typeof parsed.projectDays === 'object') doc.projectDays = parsed.projectDays
  return doc
}

/** yyyy-mm-dd in local time, so a day means the user's day, not UTC's. */
export function dayKey (time) {
  const date = new Date(time)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/**
 * Fold one batch of session events into the roll-up.
 *
 * Pure: no IO, no clock. `events` is whatever `SessionHandle.read` returned.
 * @returns the number of turn/start events seen (turns are the interesting unit).
 */
export function foldEvents (doc, events, cwd) {
  let turns = 0
  for (const event of events) {
    if (event === null || typeof event !== 'object') continue
    const isTurn = event.type === 'turn/start'
    if (!isTurn && event.type !== 'tool/call') continue
    const time = Number(event.time)
    if (!Number.isFinite(time)) continue
    const key = dayKey(time)
    const day = doc.days[key] ?? (doc.days[key] = { turns: 0, tools: 0 })
    if (isTurn) {
      day.turns += 1
      turns += 1
      if (typeof cwd === 'string' && cwd !== '') {
        const bucket = doc.projectDays[cwd] ?? (doc.projectDays[cwd] = {})
        bucket[key] = (bucket[key] ?? 0) + 1
      }
    } else {
      day.tools += 1
    }
    const date = new Date(time)
    doc.hours[date.getDay()][date.getHours()] += 1
  }
  return turns
}

/** Drop buckets older than `keepDays` so the document cannot grow forever. */
export function pruneDays (doc, now = Date.now(), keepDays = KEEP_DAYS) {
  const cutoff = dayKey(now - keepDays * DAY)
  for (const key of Object.keys(doc.days)) if (key < cutoff) delete doc.days[key]
  for (const [cwd, bucket] of Object.entries(doc.projectDays)) {
    for (const key of Object.keys(bucket)) if (key < cutoff) delete bucket[key]
    if (Object.keys(bucket).length === 0) delete doc.projectDays[cwd]
  }
  return doc
}

/**
 * Shape the cached document into per-session facts plus the shared time series.
 *
 * Windows are a *view* concern: the panel owns the 7/30/90/all switch and
 * aggregates these facts itself, so every number on screen moves together. Only
 * the heatmap stays lifetime — weekday × hour cannot be re-derived per window
 * without hundred-thousands of extra buckets.
 */
export function summarize (doc, { capDays = 400, now = Date.now() } = {}) {
  const cutoff = dayKey(now - capDays * DAY)
  const series = []
  for (const [date, bucket] of Object.entries(doc.days)) {
    if (date < cutoff) continue
    series.push({ date, turns: bucket.turns ?? 0, tools: bucket.tools ?? 0 })
  }
  series.sort((a, b) => a.date.localeCompare(b.date))

  const projectDays = {}
  for (const [cwd, bucket] of Object.entries(doc.projectDays)) {
    const days = {}
    for (const [date, turns] of Object.entries(bucket)) if (date >= cutoff) days[date] = turns
    if (Object.keys(days).length > 0) projectDays[cwd] = days
  }

  const sessions = []
  for (const [id, record] of Object.entries(doc.sessions)) {
    const tokens = record?.tokens ?? {}
    sessions.push({
      id,
      cwd: typeof record?.cwd === 'string' ? record.cwd : '',
      title: typeof record?.title === 'string' ? record.title : '',
      input: Number(tokens.input) || 0,
      output: Number(tokens.output) || 0,
      cacheRead: Number(tokens.cacheRead) || 0,
      turns: Number(record?.turns) || 0,
      lastPromptAt: Number(record?.lastPromptAt) || 0,
    })
  }

  return { generatedAt: doc.generatedAt, series, hours: doc.hours, projectDays, sessions }
}

/**
 * Read the Host's projection cache for per-session cost.
 *
 * The cache is plain JSON (no decode), and it is where DSH already keeps the
 * token totals. A missing or half-written file is skipped, never fatal.
 */
export async function readProjections (dirs) {
  const out = new Map()
  for (const dir of dirs) {
    let names
    try { names = await fs.readdir(dir) } catch { continue }
    for (const name of names) {
      if (!name.endsWith('.json')) continue
      let record
      try {
        const parsed = JSON.parse(await fs.readFile(path.join(dir, name), 'utf8'))
        record = parsed?.record ?? parsed
      } catch {
        continue
      }
      const id = name.replace(/\.json$/, '')
      const identity = record?.identity ?? {}
      const rows = record?.rows ?? {}
      const value = key => rows[key]?.val
      const totals = value('tokenUsage')?.totals ?? {}
      const stats = value('sessionStats') ?? {}
      const meta = value('sessionListMetadata') ?? {}
      const title = value('title')
      out.set(id, {
        cwd: typeof identity.cwd === 'string' ? identity.cwd : '',
        title: typeof title === 'string' ? title : '',
        turns: Number(stats.turns) || 0,
        lastPromptAt: Number(meta.lastPromptAt) || Number(identity.createdAt) || 0,
        tokens: {
          input: Number(totals.uncachedInputTokens) || 0,
          output: Number(totals.outputTokens) || 0,
          cacheRead: Number(totals.cacheReadTokens) || 0,
        },
      })
    }
  }
  return out
}

/**
 * Build the activity roll-up owner.
 *
 * @param {{ dir: string, projections: string[], persistence?: object, log?: object, now?: () => number }} options
 *   `persistence` is the Host's `sessionPersistence` service; without it the
 *   roll-up still reports cost but no time series.
 */
export function createActivity ({ dir, projections = [], persistence = undefined, log = console, now = () => Date.now() }) {
  const file = path.join(dir, 'activity.json')
  let doc = emptyDoc()
  let loaded = false
  let scanning = false
  let progress = { done: 0, total: 0 }
  let lastError = null

  async function load () {
    if (loaded) return
    loaded = true
    try {
      doc = normalizeDoc(JSON.parse(await fs.readFile(file, 'utf8')))
    } catch (error) {
      if (error?.code !== 'ENOENT') log.warn?.(`[better-tag] could not read ${file}: ${error.message}`)
    }
  }

  async function persist () {
    await fs.mkdir(dir, { recursive: true })
    const tmp = `${file}.${process.pid}.tmp`
    await fs.writeFile(tmp, JSON.stringify(doc), 'utf8')
    await fs.rename(tmp, file)
  }

  /** One pass: cost from projections, timing from whatever the logs appended. */
  /** Read the cheap half (projection cache) and merge it into the document. */
  async function hydrateCosts () {
    const costs = await readProjections(projections)
    for (const [id, record] of costs) {
      doc.sessions[id] = { ...(doc.sessions[id] ?? {}), ...record }
    }
    return costs.size
  }

  async function scan () {
    if (scanning) return
    scanning = true
    lastError = null
    try {
      await load()
      await hydrateCosts()

      let snapshots = []
      if (persistence !== undefined && typeof persistence.list === 'function') {
        try { snapshots = await persistence.list() } catch (error) { lastError = error.message }
      }
      progress = { done: 0, total: snapshots.length }

      let sinceYield = 0
      for (const snapshot of snapshots) {
        // Yield every few sessions so a background scan never starves the web
        // server (or the rest of the app) for seconds at a time.
        sinceYield += 1
        if (sinceYield >= 2) {
          sinceYield = 0
          await new Promise(resolve => setImmediate(resolve))
        }
        const header = snapshot?.header ?? {}
        const id = String(header.id ?? '')
        if (id === '') continue
        const known = doc.sessions[id] ?? {}
        const cwd = typeof header.cwd === 'string' ? header.cwd : known.cwd ?? ''
        if (known.cwd !== cwd) doc.sessions[id] = { ...known, cwd }
        progress.done += 1

        const seen = Number(known.seq)
        const eventCount = Number(snapshot.eventCount)
        if (Number.isFinite(seen) && Number.isFinite(eventCount) && seen >= eventCount - 1) continue

        let handle
        try {
          handle = await persistence.open(id, 'read')
          const inherited = Number(header.inheritedEventCount)
          const floor = Number.isFinite(inherited) && inherited > 0 ? inherited : 0
          const offset = Number.isFinite(seen) && seen >= 0 ? seen + 1 : floor
          const result = await handle.read(offset, MAX_READ)
          const events = Array.isArray(result?.events) ? result.events : []
          foldEvents(doc, events, cwd)
          const lastSeq = events.reduce((max, event) => Number.isFinite(Number(event?.seq)) ? Math.max(max, Number(event.seq)) : max, Number.isFinite(seen) ? seen : -1)
          doc.sessions[id] = { ...(doc.sessions[id] ?? {}), cwd, seq: lastSeq }
        } catch (error) {
          lastError = error?.message ?? String(error)
        } finally {
          if (handle !== undefined) await handle.close?.().catch(() => {})
        }
      }

      pruneDays(doc, now())
      doc.generatedAt = now()
      await persist()
    } catch (error) {
      lastError = error?.message ?? String(error)
      log.warn?.(`[better-tag] activity scan failed: ${lastError}`)
    } finally {
      scanning = false
    }
  }

  return {
    /** Kick a scan if the document is missing or older than `maxAgeMs`. */
    ensure (maxAgeMs = 6 * 60 * 60 * 1000) {
      if (scanning) return
      const age = now() - (doc.generatedAt || 0)
      if (age < maxAgeMs) return
      void scan()
    },
    refresh () {
      if (!scanning) void scan()
    },
    /** Everything the endpoint needs, including how far the scan has got. */
    async snapshot (days = 400) {
      await load()
      // The first paint should already show cost: read the projection cache
      // inline (a few hundred small files) instead of waiting for the scan.
      if (Object.keys(doc.sessions).length === 0) await hydrateCosts()
      if (!doc.generatedAt) doc.generatedAt = now()
      return {
        scanning,
        progress,
        error: lastError,
        ready: doc.generatedAt > 0,
        hasPersistence: persistence !== undefined,
        data: summarize(doc, { capDays: days, now: now() }),
      }
    },
    /** Test seam: run one pass synchronously and hand back nothing. */
    async scanNow () { await scan() },
  }
}
