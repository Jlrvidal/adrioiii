import test from 'node:test'
import assert from 'node:assert/strict'
import { dailyFrames, elapsed, photoSeries, seriesKey } from '../src/series.js'
import { crop } from '../src/camera.js'
const shot = (taken, slot, perspective, zone_id) => ({
  taken,
  slot,
  perspective,
  zone_id,
})
test('Las series respetan las zonas y las perspectivas sin mezclar portales ni inventar etiquetas', () => {
  const rows = [
    shot('2026-03-30', 1, 'front', 'portal1'),
    shot('2026-03-29', 2, 'front', 'portal1'),
    shot('2026-03-29', 1, 'rear', 'portal1'),
    shot('2026-03-27', 1, 'front', 'portal2'),
    shot('2026-03-26', 1, 'front'),
    shot('2026-03-28', 2, null, 'front'),
    shot('2026-03-25', 1, null),
    shot('2026-03-24', 1, null),
  ]
  const copy = structuredClone(rows)
  const result = photoSeries(rows)
  assert.deepEqual(result, [
    { id: 'portal1', frames: [rows[2], rows[0]] },
    { id: 'front', frames: [rows[4], rows[5]] },
  ])
  assert.equal(seriesKey(rows[6]), '')
  assert.deepEqual(rows, copy)
  assert.deepEqual(dailyFrames([...rows].reverse()), dailyFrames(rows))
  assert.equal(elapsed(rows[2], rows[0]), '1 día')
  assert.equal(elapsed(rows[1], rows[2]), 'Mismo día')
  assert.equal(elapsed(rows[4], rows[0]), '4 días')
})
test('Dos fotos del mismo día no constituyen una serie y las perspectivas de interior se conservan', () => {
  const a = shot('2026-03-01', 2, 'inside'),
    b = shot('2026-03-01', 1, 'inside')
  assert.deepEqual(photoSeries([a, b]), [])
  assert.equal(
    photoSeries([a, b, shot('2026-03-02', 1, 'inside')])[0].id,
    'inside',
  )
})
test('La cámara recorta alrededor del centro sin estirar la imagen ni ampliarla', () => {
  assert.deepEqual(crop(1920, 1080, 1), [420, 0, 1080, 1080, 1080, 1080])
  assert.deepEqual(crop(720, 1280, 1.5), [0, 400, 720, 480, 720, 480])
  assert.deepEqual(crop(4000, 3000, 4 / 3), [0, 0, 4000, 3000, 1600, 1200])
})
