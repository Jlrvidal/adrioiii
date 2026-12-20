import test from 'node:test'
import assert from 'node:assert/strict'
import { chapters, totals } from '../src/chronicle.js'
import { pairAngle, asPhotographed } from '../src/viewer.js'
import { defaults } from '../src/schedule.js'

test('Comparar prioriza la perspectiva elegida y exige días de captura distintos', () => {
  const photos = [
    ['01', 'front'],
    ['02', 'rear'],
    ['03', 'front'],
    ['04', 'rear'],
    ['05', 'side'],
    ['05', 'side'],
    ['06', null],
  ].map(([taken, perspective]) => ({ taken: '2026-12-' + taken, perspective }))
  assert.equal(pairAngle(photos, 'front'), 'front')
  assert.equal(pairAngle(photos, 'side'), 'rear')
  assert.equal(pairAngle(photos.slice(4)), '')
  assert.equal(pairAngle(photos.slice(0, 2)), '')
})

test('El plan usa el día de captura y separa una fase asignada de las previstas', () => {
  const state = defaults()
  const photo = asPhotographed(state, {
    taken: '2027-03-16',
    phase_id: 'facade',
  })
  assert.equal(photo.expected, 'Cimentación + Garajes')
  assert.equal(photo.caption, 'Fachadas')
  assert.ok(photo.progress[0] > 0.75 && photo.progress[0] < 1)
  assert.equal(
    asPhotographed(state, { taken: '2026-11-30' }).expected,
    'Antes del inicio previsto',
  )
  assert.equal(
    asPhotographed(state, { taken: '2029-04-01' }).expected,
    'Fin previsto',
  )
})
test('El diario agrupa por captura, evita duplicar adjuntos e interpreta las revisiones en Madrid', () => {
  const date = '2026-12-01'
  const photos = [
    { taken: date, slot: 1 },
    { taken: date, slot: 2 },
    { taken: '2026-11-06', legacy: 'archivo.webp' },
  ]
  const feed = [
    { row: { photo: date + '/1.jpg' }, date },
    { item: {}, date },
    { row: { photo: 'archivo.webp' }, date: '2026-11-06' },
  ]
  const history = [
    { revision: 0, published_at: '2026-01-10T00:00Z' },
    { revision: 1, published_at: '2026-11-30T23:10Z' },
    { revision: 2, published_at: '2026-12-03T11:00Z' },
  ]
  const months = chapters(photos, feed, history)
  assert.deepEqual(
    months.map((m) => m.key),
    ['2026-12', '2026-11'],
  )
  assert.deepEqual(
    months[0].days.map((d) => d.date),
    ['2026-12-03', date],
  )
  assert.deepEqual(months[0].days[1].photos, [photos[1]])
  assert.equal(
    totals(months[0]),
    '2 fotos · 1 observación · 1 comentario · 2 actualizaciones del calendario',
  )
  assert.equal(totals(months[1]), '1 foto · 1 observación')
  assert.deepEqual(chapters([], [], []), [])
})

test('Trasladar la foto a otro mes conserva la fecha de la nota y cuenta la captura una vez', () => {
  const months = chapters(
    [{ taken: '2026-11-30', slot: 1 }],
    [{ date: '2026-12-01', row: { photo: '2026-11-30/1.jpg' } }],
    [],
  )
  assert.deepEqual(months.map(totals), ['1 observación', '1 foto'])
})
