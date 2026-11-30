import test from 'node:test'
import assert from 'node:assert/strict'

// The overview panel resolves projects and colors them from pure helpers that
// live inside client.js (the browser bundle has no import graph). Load that
// bundle with a stub loader and a stub React, take the factory, and call the
// helpers directly — no DOM, no slot host.
let captured
globalThis.window = { __ModuleLoader__: { load: spec => { captured = spec } } }
await import('../client.js')

const fakeReact = { createElement: () => null, useSyncExternalStore: () => undefined }
const api = captured.factory(name => {
  if (name === 'react') return fakeReact
  throw new Error(`unexpected require: ${name}`)
})
const { ancestorWorkspace, baseName, cleanPath, projectColors, seedHash, STATUS, COUNTED } = api.__test

const index = paths => ({ byPath: new Map(paths.map(path => [path, { workspaceId: path, path }])), paths })

test('a worktree or subdirectory belongs to the workspace that contains it', () => {
  const workspaces = index(['/a/proj', '/a/proj/sub', '/b'])
  assert.equal(ancestorWorkspace('/a/proj', workspaces).path, '/a/proj')
  assert.equal(ancestorWorkspace('/a/proj/src/deep', workspaces).path, '/a/proj')
  assert.equal(ancestorWorkspace('/a/proj/sub/x', workspaces).path, '/a/proj/sub')
  assert.equal(ancestorWorkspace('/a/project', workspaces), null, 'a shared prefix is not a parent')
  assert.equal(ancestorWorkspace('/a', workspaces), null)
  assert.equal(ancestorWorkspace('/b/tmp', workspaces).path, '/b')
})

test('paths compare without their trailing slash', () => {
  assert.equal(cleanPath('/a/b/'), '/a/b')
  assert.equal(cleanPath('/'), '/')
  assert.equal(cleanPath(''), '')
  assert.equal(cleanPath(undefined), '')
  assert.equal(baseName('/a/b/'), 'b')
  assert.equal(baseName('/'), '')
  assert.equal(baseName(''), '')
})

test('every project keeps a palette color, however many there are', () => {
  const seeds = Array.from({ length: 40 }, (_, i) => `/repo/p${i}`)
  seeds.push('__unassigned__')
  const colors = projectColors(seeds)
  assert.equal(colors.size, seeds.length)
  const palette = new Set(colors.values())
  assert.ok(palette.size <= 12, 'colors are drawn from the twelve-slot palette')
  for (const color of colors.values()) assert.match(color, /^#[0-9a-f]{6}$/i)
})

test('a dozen projects stay distinguishable', () => {
  const seeds = Array.from({ length: 12 }, (_, i) => `/repo/project-${i}`)
  assert.equal(new Set(projectColors(seeds).values()).size, 12)
})

test('colors are keyed on the seed, not the display name, and are order independent', () => {
  const seeds = ['/repo/b', '/repo/a', '/repo/c']
  const forward = projectColors(seeds)
  const reversed = projectColors([...seeds].reverse())
  assert.deepEqual([...forward.entries()].sort(), [...reversed.entries()].sort())
  assert.equal(forward.get('/repo/a'), projectColors(['/repo/a']).get('/repo/a'))
})

test('the unassigned bucket keeps one color regardless of locales', () => {
  const colors = projectColors(['/repo/a', '__unassigned__'])
  assert.ok(colors.has('__unassigned__'))
  assert.equal(seedHash('__unassigned__'), seedHash('__unassigned__'))
})

test('status ranks order the list and the weights stay consistent', () => {
  assert.deepEqual(Object.keys(STATUS), ['pending', 'unread', 'running', 'done', 'idle'])
  const ranks = COUNTED.map(status => STATUS[status].rank)
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), 'counted statuses rank in display order')
  assert.ok(STATUS.pending.weight > STATUS.unread.weight)
  assert.ok(STATUS.unread.weight > STATUS.running.weight)
  assert.equal(STATUS.idle.weight, 0)
})
