import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeHome,
  homeActivity,
  homeLabel,
  homePlan,
  homes,
} from '../src/home-data.js'
import { sealHome, unsealHome } from '../src/home-storage.js'
const p = {
  portal: 2,
  level: 2,
  door: 'A',
  rooms: 2,
  garage: 2,
  space: 173,
  locker: 1,
  box: 8,
  area: 8442,
}
const phrase = 'Una frase de ejemplo que no se usa'
test('La ficha solo acepta campos previstos y marca únicamente las cuatro ubicaciones documentadas', () => {
  assert.equal(Object.keys(homes).length, 4)
  assert.deepEqual(normalizeHome({ ...p, rooms: 3, email: 'ignorado' }), p)
  assert.equal(homeLabel(p), 'Portal 2 · Bajo A')
  assert.equal(homePlan(p).code, 'V2D.03')
  assert.equal(homePlan({ ...p, level: 3 }), undefined)
  assert.equal(normalizeHome({ ...p, garage: 0 }).space, 0)
  for (const field of [
    { portal: 4 },
    { door: 'A<script>' },
    { area: -1 },
    { space: 2000 },
    { level: 0 },
    { box: 1.5 },
    { locker: 3 },
  ])
    assert.throws(() => normalizeHome({ ...p, ...field }))
})
test('Actividad por portal, con fecha de publicación y entradas enlazadas', () => {
  const rows = [
    {
      zone_id: 'portal2',
      taken: '2026-11-17',
      slot: 1,
      published_at: '2026-12-01',
      zone_note: 'Nota',
    },
    {
      zone_id: 'portal2',
      taken: '2026-11-25',
      slot: 2,
      published_at: '2026-11-25',
    },
    {
      zone_id: 'portal1',
      taken: '2026-12-02',
      slot: 1,
      published_at: '2026-12-02',
    },
  ]
  const result = homeActivity(
    p,
    rows,
    [
      {
        observed: '2026-11-17',
        photo: '2026-11-17/1.jpg',
        title: 'Entrada',
        body: 'Cimientos',
      },
    ],
    [
      { posted_on: '2026-12-05', body: 'PORTAL 2' },
      { posted_on: '2026-12-06', body: 'Portal 20' },
    ],
    Date.parse('2026-11-28'),
  )
  assert.deepEqual(result.rows, [rows[1], rows[0]])
  assert.equal(result.fresh, 1)
  assert.deepEqual(
    result.items.map((x) => x.text),
    ['PORTAL 2', 'Nota', 'Entrada · Cimientos'],
  )
  assert.equal(homeActivity(p, rows, [], [], 0).fresh, 0)
})
test('La copia local cifra la ficha, rechaza modificaciones y exige la frase correcta', async () => {
  const data = await sealHome(p, phrase)
  assert.notEqual(await sealHome(p, phrase), data)
  assert.equal(
    (await sealHome({ ...p, door: '', space: 0 }, phrase)).length,
    data.length,
  )
  assert.deepEqual(await unsealHome(data, phrase), p)
  await assert.rejects(unsealHome(data, 'Otra frase distinta que falla'))
  await assert.rejects(
    unsealHome(
      data.slice(0, 80) + (data[80] === 'm' ? 'k' : 'm') + data.slice(81),
      phrase,
    ),
  )
  await assert.rejects(unsealHome('incompleta', phrase))
  await assert.rejects(sealHome(p, 'corta'))
})
