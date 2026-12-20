import test from 'node:test'
import assert from 'node:assert/strict'
import { photoZone, zoneRows, zones } from '../src/zones.js'
import { layerProgress } from '../src/explorer.js'

test('El mapa solo deduce ubicaciones inequívocas y prioriza la zona explícita', () => {
  assert.equal(zones.length, 9)
  for (const [zone_id] of zones)
    assert.equal(photoZone({ zone_id, perspective: 'side' }), zone_id)
  for (const perspective of ['front', 'side', 'rear', 'parking'])
    assert.equal(photoZone({ perspective }), perspective)
  for (const perspective of ['general', 'inside', null, 'portal1'])
    assert.equal(photoZone({ perspective, phase_id: 'parking' }), 'none')
  assert.deepEqual(layerProgress('map', 0, [], null), Array(7).fill(1))
})
test('Las fotos de una zona se ordenan por fecha y plaza sin modificar el álbum', () => {
  const rows = [
    { taken: '2026-03-04', slot: 1, perspective: 'front' },
    { taken: '2026-03-04', slot: 2, zone_id: 'front' },
    { taken: '2026-03-01', slot: 3, perspective: 'front' },
    { taken: '2026-03-09', slot: 1 },
  ]
  assert.deepEqual(
    zoneRows(rows, 'front').map((r) => r.slot),
    [2, 1, 3],
  )
  assert.deepEqual(
    zoneRows(rows, 'front', true).map((r) => r.slot),
    [3, 1, 2],
  )
  assert.deepEqual(zoneRows(rows, 'none'), [rows[3]])
  assert.equal(zoneRows(rows, 'all').length, 4)
  assert.equal(rows[0].slot, 1)
})
