import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { createActivity, dayKey, foldEvents, pruneDays, summarize } from '../src/activity.js'

const NOON = new Date(2026, 10, 30, 12, 0, 0).getTime() // 2026-11-30 12:00 local
const HOUR = 3_600_000
const DAY = 86_400_000

function freshDoc () {
  return { version: 1, generatedAt: 0, sessions: {}, days: {}, hours: Array.from({ length: 7 }, () => new Array(24).fill(0)), projectDays: {} }
}

test('days are keyed in local time, not UTC', () => {
  assert.equal(dayKey(new Date(2026, 0, 2, 0, 30).getTime()), '2026-01-02')
  assert.equal(dayKey(new Date(2026, 0, 2, 23, 30).getTime()), '2026-01-02')
})

test('folding events counts turns and tool calls into day, hour and project buckets', () => {
  const doc = freshDoc()
  const events = [
    { type: 'turn/start', seq: 1, time: NOON },
    { type: 'tool/call', seq: 2, time: NOON + HOUR },
    { type: 'tool/call', seq: 3, time: NOON + 2 * HOUR },
    { type: 'turn/start', seq: 4, time: NOON + DAY },
    { type: 'assistant/message', seq: 5, time: NOON },
  ]
  const turns = foldEvents(doc, events, '/repo/a')
  assert.equal(turns, 2)
  assert.deepEqual(doc.days['2026-11-30'], { turns: 1, tools: 2 })
  assert.deepEqual(doc.days['2026-12-01'], { turns: 1, tools: 0 })
  assert.equal(doc.projectDays['/repo/a']['2026-11-30'], 1)
  assert.equal(doc.projectDays['/repo/a']['2026-12-01'], 1)
  const weekday = new Date(NOON).getDay()
  assert.equal(doc.hours[weekday][12], 1, 'assistant messages are not activity events; only turns and tool calls count')
  assert.equal(doc.hours[weekday][13], 1)
  assert.equal(doc.hours[weekday][14], 1)
})

test('folding ignores junk and events without a usable time', () => {
  const doc = freshDoc()
  const turns = foldEvents(doc, [null, {}, { type: 'tool/call' }, { type: 'turn/start', time: 'nope' }], '/repo/a')
  assert.equal(turns, 0)
  assert.deepEqual(doc.days, {})
})

test('pruning keeps the window and drops empty projects', () => {
  const doc = freshDoc()
  doc.days['2026-01-01'] = { turns: 1, tools: 0 }
  doc.days[dayKey(NOON)] = { turns: 2, tools: 0 }
  doc.projectDays['/old'] = { '2026-01-01': 1 }
  doc.projectDays['/new'] = { [dayKey(NOON)]: 2 }
  pruneDays(doc, NOON, 30)
  assert.equal(doc.days['2026-01-01'], undefined)
  assert.ok(doc.days[dayKey(NOON)])
  assert.equal(doc.projectDays['/old'], undefined)
  assert.ok(doc.projectDays['/new'])
})

test('the summary rolls sessions up per project and keeps the series inside the window', () => {
  const doc = freshDoc()
  doc.generatedAt = NOON
  doc.sessions = {
    a: { cwd: '/repo/a', title: 'A one', turns: 3, tokens: { input: 100, output: 50, cacheRead: 900 }, lastPromptAt: NOON - 2 * DAY, seq: 10 },
    b: { cwd: '/repo/a', title: 'A two', turns: 1, tokens: { input: 10, output: 5, cacheRead: 90 }, lastPromptAt: NOON - 40 * DAY, seq: 4 },
    c: { cwd: '/repo/b', title: '', turns: 0, tokens: { input: 0, output: 0, cacheRead: 0 }, lastPromptAt: 0, seq: 1 },
  }
  doc.days[dayKey(NOON)] = { turns: 4, tools: 9 }
  doc.days['2026-01-01'] = { turns: 1, tools: 1 }
  doc.projectDays['/repo/a'] = { [dayKey(NOON)]: 4, '2026-01-01': 1 }

  const view = summarize(doc, { days: 30, now: NOON })
  assert.equal(view.series.length, 1, 'only the recent day survives the 30-day window')
  assert.equal(view.series[0].tools, 9)
  const projectA = view.projects.find(p => p.cwd === '/repo/a')
  assert.equal(projectA.sessions, 2)
  assert.equal(projectA.input, 110)
  assert.equal(projectA.turns, 4)
  assert.deepEqual(Object.keys(projectA.days), [dayKey(NOON)])
  assert.equal(view.sessionsLite.length, 2, 'sessions without spend stay out of the histogram')
  const idle = view.sessionsLite.find(s => s.id === 'b')
  assert.equal(idle.idleDays, 40)
})

test('a scan reads only the events appended since the last pass', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'better-tag-activity-'))
  const projDir = path.join(dir, 'proj')
  await fs.mkdir(projDir, { recursive: true })
  await fs.writeFile(path.join(projDir, 's1.json'), JSON.stringify({
    record: {
      identity: { cwd: '/repo/a', createdAt: NOON - DAY },
      rows: {
        tokenUsage: { val: { totals: { uncachedInputTokens: 10, outputTokens: 5, cacheReadTokens: 0 } } },
        sessionStats: { val: { turns: 1 } },
        sessionListMetadata: { val: { lastPromptAt: NOON - DAY } },
        title: { val: 'first' },
      },
    },
  }), 'utf8')

  const reads = []
  const events = [
    { type: 'turn/start', seq: 0, time: NOON - DAY },
    { type: 'tool/call', seq: 1, time: NOON - DAY },
  ]
  const persistence = {
    list: async () => [{ header: { id: 's1', cwd: '/repo/a' }, eventCount: events.length }],
    open: async () => ({
      read: async offset => { reads.push(offset); return { events: events.filter(e => e.seq >= offset) } },
      close: async () => {},
    }),
  }
  const activity = createActivity({ dir: path.join(dir, 'store'), projections: [projDir], persistence, now: () => NOON })

  let view = await activity.snapshot(30)
  assert.equal(view.ready, false)
  await activity.scanNow()
  view = await activity.snapshot(30)
  assert.equal(view.ready, true)
  assert.equal(view.data.series.length, 1)
  assert.equal(view.data.series[0].turns, 1)
  assert.equal(view.data.sessionsLite[0].title, 'first')
  assert.deepEqual(reads, [0])

  // second pass: nothing was appended, so nothing is read
  await activity.scanNow()
  assert.deepEqual(reads, [0])

  // a new event arrives; the next pass starts after the seq already folded
  events.push({ type: 'turn/start', seq: 2, time: NOON })
  persistence.list = async () => [{ header: { id: 's1', cwd: '/repo/a' }, eventCount: events.length }]
  await activity.scanNow()
  assert.deepEqual(reads, [0, 2])
  view = await activity.snapshot(30)
  assert.equal(view.data.series.length, 2, 'the appended turn landed on the next day')
  assert.equal(view.data.series.reduce((n, entry) => n + entry.turns, 0), 2)
  await fs.rm(dir, { recursive: true, force: true })
})

test('a broken projection file is skipped instead of failing the scan', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'better-tag-activity-bad-'))
  const projDir = path.join(dir, 'proj')
  await fs.mkdir(projDir, { recursive: true })
  await fs.writeFile(path.join(projDir, 'broken.json'), '{not json', 'utf8')
  const activity = createActivity({ dir: path.join(dir, 'store'), projections: [projDir], now: () => NOON })
  await activity.scanNow()
  const view = await activity.snapshot(7)
  assert.equal(view.data.projects.length, 0)
  assert.equal(view.data.series.length, 0)
  await fs.rm(dir, { recursive: true, force: true })
})
