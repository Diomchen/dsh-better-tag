import test from 'node:test'
import assert from 'node:assert/strict'

// Same loader stub as client-projects.test.js: client.js is a browser bundle, so
// the pure helpers are reached through the factory rather than an import.
let captured
globalThis.window = { __ModuleLoader__: { load: spec => { captured = spec } } }
await import('../client.js')

const fakeReact = { createElement: () => null, useSyncExternalStore: () => undefined }
const api = captured.factory(name => {
  if (name === 'react') return fakeReact
  throw new Error(`unexpected require: ${name}`)
})
const { tagFilterMatches } = api.__test

test('an empty selection keeps every session', () => {
  assert.equal(tagFilterMatches([], [], 'all'), true)
  assert.equal(tagFilterMatches(['a', 'b'], [], 'any'), true)
})

test('all-of needs every selected tag on the session', () => {
  assert.equal(tagFilterMatches(['a', 'b', 'c'], ['a', 'b'], 'all'), true)
  assert.equal(tagFilterMatches(['a', 'b'], ['a', 'b'], 'all'), true)
  assert.equal(tagFilterMatches(['a'], ['a', 'b'], 'all'), false)
  assert.equal(tagFilterMatches([], ['a'], 'all'), false)
})

test('any-of needs one of the selected tags', () => {
  assert.equal(tagFilterMatches(['a'], ['a', 'b'], 'any'), true)
  assert.equal(tagFilterMatches(['b'], ['a', 'b'], 'any'), true)
  assert.equal(tagFilterMatches(['c'], ['a', 'b'], 'any'), false)
  assert.equal(tagFilterMatches([], ['a', 'b'], 'any'), false)
})

test('duplicates on either side do not change the verdict', () => {
  assert.equal(tagFilterMatches(['a', 'a'], ['a'], 'all'), true)
  assert.equal(tagFilterMatches(['a'], ['a', 'a'], 'all'), true)
  assert.equal(tagFilterMatches(['a'], ['a', 'a'], 'any'), true)
})

test('unknown ids never match', () => {
  assert.equal(tagFilterMatches(['a'], ['missing'], 'all'), false)
  assert.equal(tagFilterMatches(['a'], ['missing'], 'any'), false)
})
