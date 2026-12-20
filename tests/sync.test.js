import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, edit } from '../src/schedule.js'
import { ScheduleStore } from '../src/sync.js'
test('Failed writes recover on reload; competing revisions preserve draft; visitors cannot stage', async () => {
  const cache = new Map(),
    storage = {
      getItem: (k) => cache.get(k),
      setItem: (k, v) => cache.set(k, v),
      removeItem: (k) => cache.delete(k),
    }
  const row = {
    revision: 0,
    state: defaults(),
    updated_at: new Date().toISOString(),
  }
  let calls = 0
  const api = {
    scope: 'example',
    owner: 'uid',
    load: async () => row,
    save: async () => {
      calls++
      throw Error('offline')
    },
  }
  const make = () => new ScheduleStore(api, storage, () => {})
  const a = make()
  await a.refresh()
  assert.throws(() => a.stage(row.state))
  assert.equal(calls, 0)
  a.authorize(true)
  const next = edit(a.state, 'optimista', 0, 0, 4)
  a.stage(next)
  await a.refresh()
  assert.equal(calls, 0)
  await a.publish(a.draft)
  const b = make()
  b.authorize(true)
  assert.deepEqual(b.state, next)
  row.revision++
  await b.refresh()
  assert.equal(b.conflict, true)
  assert.equal(calls, 1)
  b.authorize(false)
  assert.deepEqual(b.state, row.state)
  assert.ok(cache.has(b.key))
})
test('Solo se puede publicar el borrador revisado y una sola vez', async () => {
  const cache = new Map(),
    row = {
      revision: 0,
      state: defaults(),
      updated_at: new Date().toISOString(),
    }
  let resolve,
    finish,
    calls = 0
  const api = {
    scope: 'p',
    owner: 'u',
    load: async () => row,
    save: (base, state) => {
      calls++
      return new Promise(
        (r) =>
          (finish = () => {
            Object.assign(row, { revision: base + 1, state })
            r({ ...row })
          }),
      )
    },
  }
  const a = new ScheduleStore(
    api,
    {
      getItem: (k) => cache.get(k),
      setItem: (k, v) => cache.set(k, v),
      removeItem: (k) => cache.delete(k),
    },
    () => {},
  )
  a.authorize(true)
  await a.refresh()
  api.load = () => new Promise((r) => (resolve = r))
  const stale = a.refresh()
  a.stage(edit(a.state, 'optimista', 0, 0, 4))
  const first = a.draft
  a.stage(edit(a.state, 'optimista', 0, 0, 5))
  await a.publish(first)
  assert.equal(calls, 0)
  resolve({ ...row })
  await stale
  assert.equal(a.state.plans.optimista[0].d, 5)
  const publish = a.publish(a.draft)
  await a.publish(a.draft)
  assert.throws(() => a.stage(defaults()))
  assert.equal(calls, 1)
  finish()
  await publish
  assert.equal(row.revision, 1)
  assert.equal(a.draft, null)
  assert.ok(!cache.has(a.key))
})

test('Only the validated published schedule recovers as a public cache', async () => {
  const cache = new Map(),
    storage = {
      getItem: (k) => cache.get(k),
      setItem: (k, v) => cache.set(k, v),
    }
  const api = {
    scope: 'test',
    owner: 'owner',
    load: async () => ({
      state: defaults(),
      revision: 0,
      updated_at: new Date().toISOString(),
    }),
  }
  const a = new ScheduleStore(api, storage, () => {})
  await a.refresh()
  const b = new ScheduleStore(
    {
      ...api,
      load: async () => {
        throw Error('internal')
      },
    },
    storage,
    () => {},
  )
  b.loadCache()
  await b.refresh()
  assert.equal(b.message, 'Mostrando la última información disponible.')
  assert.deepEqual(b.state, defaults())
  assert.equal(b.revision, null)
})
