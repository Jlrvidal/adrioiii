import test from 'node:test'
import assert from 'node:assert/strict'
import { collectUpdates } from '../src/alerts.js'
import { impact } from '../src/admin.js'
import { imageCache } from '../src/album.js'
import { records, lookup } from '../src/tools.js'
import { defaults, edit } from '../src/schedule.js'

test('Los avisos respetan las categorías y no vuelven a contar fotos de una misma serie', () => {
  const events = [
    { type: 'photo', times: [5, 15, 20], at: 20 },
    { type: 'comment', at: 31 },
    { type: 'entry', at: 17 },
    { type: 'plan', at: 12 },
  ]
  const { marks, message } = collectUpdates(events, {
    photo: 10,
    plan: 12,
    entry: 8,
  })
  assert.equal(message, '2 fotos · 1 observación')
  assert.deepEqual(marks, { photo: 20, plan: 12, entry: 17 })
  assert.equal(collectUpdates(events, marks).message, '')
  assert.equal(collectUpdates(events, {}).message, '')
})
test('El buscador combina fecha, fase, perspectiva y tildes sobre publicaciones', () => {
  const data = records({
    schedule: defaults,
    gallery: {
      rows: () => [
        {
          taken: '2026-12-03',
          slot: 1,
          perspective: 'front',
          phase_id: 'foundation',
        },
      ],
    },
    book: {
      rows: [
        { id: 1, title: 'Torre', body: 'La grúa', observed: '2026-12-05' },
      ],
    },
    notes: { items: () => [] },
  })
  assert.equal(lookup(data, '03/12/2026 fachada cimentacion')[0].type, 2)
  assert.equal(lookup(data, 'GRUA torre', 3)[0].target, 'observacion-1')
  assert.equal(lookup(data, 'diciembre', 4).length, 0)
  assert.equal(lookup(data, '', 1).length, 7)
})
test('Impacto del borrador por escenario, sin modificar la publicación', () => {
  const state = defaults()
  const result = impact(state, edit(state, 'pesimista', 0, 0, 5))
  assert.equal(result.find((r) => r.name === 'realista').after, 29)
  assert.equal(result.find((r) => r.name === 'realista').before, 28)
  assert.equal(state.plans.pesimista[0].d, 4)
  assert.ok(result.some((r) => r.changed > 1))
})
test('La caché limita tamaño y cantidad, mantiene lo reciente y descarta cargas fallidas', async () => {
  const cache = imageCache(2, 5)
  cache.set('a', Promise.resolve('aa'))
  cache.set('b', Promise.resolve('bb'))
  await cache.get('a')
  cache.set('c', Promise.resolve('ccc'))
  await cache.get('c')
  assert.equal(cache.has('b'), false)
  assert.equal(cache.has('a'), true)
  cache.set('d', Promise.resolve('dddd'))
  await cache.get('d')
  assert.deepEqual([...cache.keys()], ['d'])
  cache.set('error', Promise.reject(new Error()))
  await Promise.resolve()
  assert.equal(cache.has('error'), false)
})
