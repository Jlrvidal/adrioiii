import test from 'node:test'
import assert from 'node:assert/strict'
import { photoGroups, layoutSpots, spots } from '../src/orbit-photos.js'
import { dailyFrames } from '../src/series.js'
import { framing } from '../src/orbit.js'
import { zones } from '../src/zones.js'

test('Las fotos de la maqueta respetan la zona explícita y conservan las tres plazas de cada día', () => {
  const rows = [
    { zone_id: 'portal1', perspective: 'side', taken: '2026-12-19', slot: 2 },
    { zone_id: 'portal1', taken: '2026-12-19', slot: 1 },
    { zone_id: 'portal1', taken: '2026-12-19', slot: 3 },
    { perspective: 'side', taken: '2026-12-10', slot: 1 },
    { perspective: 'general', taken: '2026-12-08', slot: 1 },
    { zone_id: 'portal1', taken: '2026-11-18', slot: 1 },
    { perspective: 'inside', taken: '2026-12-20', slot: 1 },
  ]
  const groups = photoGroups(rows)
  assert.deepEqual(groups.get('side'), [rows[3]])
  assert.deepEqual(groups.get('none'), [rows[4], rows[6]])
  assert.deepEqual(groups.get('portal1'), [rows[5], rows[1], rows[0], rows[2]])
  assert.deepEqual(dailyFrames(groups.get('portal1')), [rows[5], rows[1]])
  assert.equal(groups.get('parking').length, 0)
  assert.equal([...groups.values()].flat().length, rows.length)
})

test('Cada zona tiene un punto visible y seleccionable en su propia vista sin pisar otros marcadores', () => {
  const groups = photoGroups(
    zones.map(([zone_id]) => ({ zone_id, taken: '2026-12-12', slot: 1 })),
  )
  for (const [id] of zones) {
    const [yaw, pitch] = spots[id].view,
      section = id === 'parking'
    for (const [w, h] of [
      [320, 90],
      [390, 194],
      [843, 569],
      [365, 151],
    ]) {
      const { project } = framing(yaw, pitch, w / h, 7, section)
      const pins = layoutSpots(
        groups,
        id,
        project,
        { yaw, pitch, section },
        w,
        h,
      )
      assert.ok(pins.has(id), id + ' a ' + w)
      if (section) assert.equal(pins.size, 1)
      else assert.ok(!pins.has('parking'))
      const points = [...pins.values()]
      for (const [i, p] of points.entries()) {
        assert.ok(p.x >= 28 && p.x <= w - 28 && p.y >= 23 && p.y <= h - 23)
        assert.ok(
          points
            .slice(i + 1)
            .every(
              (q) => Math.abs(p.x - q.x) >= 60 || Math.abs(p.y - q.y) >= 46,
            ),
        )
      }
    }
  }
})

test('Girar oculta la fachada opuesta y el zoom descarta puntos fuera del encuadre', () => {
  const groups = photoGroups(
    ['front', 'rear', 'side'].map((zone_id) => ({
      zone_id,
      taken: '2026-12-12',
      slot: 1,
    })),
  )
  const view = { yaw: 360, pitch: 8, section: false }
  const project = framing(360, 8, 1, 7, false).project
  assert.deepEqual(
    [...layoutSpots(groups, 'front', project, view, 380, 380).keys()],
    ['front'],
  )
  assert.equal(
    layoutSpots(groups, 'front', () => [1.2, 0], view, 380, 380).size,
    0,
  )
})
