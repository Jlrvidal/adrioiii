import test from 'node:test'
import assert from 'node:assert/strict'
import {
  outline,
  footprint,
  withinFloor,
  sitePoint,
  elevations,
} from '../src/site.js'
import { layerProgress } from '../src/explorer.js'

test('La proyección conserva los vértices del plano, incluido el ala oblicua', () => {
  assert.equal(footprint.length, 18)
  for (const [i, p] of footprint.entries()) {
    const [a, b] = sitePoint(...p)
    assert.ok(Math.hypot(a - outline[i][0], b - outline[i][1]) < 0.02)
  }
  assert.deepEqual(sitePoint(10, 0), [934, 171])
  assert.deepEqual(sitePoint(0, 0), [128, 436])
})

test('Los tres portales rodean un patio con paso lateral libre', () => {
  for (const p of [
    [4.5, 5.3],
    [8.4, 3.5],
    [4, 1],
    [1, 2],
  ])
    assert.ok(withinFloor(...p))
  for (const p of [
    [5, 3],
    [0.6, 3.55],
    [4.5, 4],
    [-1, 0],
  ])
    assert.ok(!withinFloor(...p))
})

test('Los dos alzados tienen cuatro plantas y terrazas distintas según la altura', () => {
  for (const [side, floors] of elevations.entries()) {
    assert.equal(floors.length, 4)
    assert.equal(floors[0].bays.length, 0)
    assert.notDeepEqual(floors[1].bays, floors[3].bays)
    for (const floor of floors) {
      for (const [a, b] of Object.values(floor).flat()) {
        assert.ok(a >= 0 && a < b && b <= (side ? 6 : 10))
      }
    }
  }
  assert.deepEqual(layerProgress('aerial', 0, [], null), Array(7).fill(1))
})
