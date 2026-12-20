import test from 'node:test'
import assert from 'node:assert/strict'
import { layerProgress } from '../src/explorer.js'
import { constructionAt } from '../src/simulation.js'
import { defaults } from '../src/schedule.js'

test('El explorador conserva el avance de las fases simultáneas al abrir la portada', () => {
  const state = defaults()
  const start = constructionAt(state, 3.5)
  assert.deepEqual(layerProgress('phase', 1, [], start), [
    0.875,
    0.1,
    null,
    null,
    null,
    null,
    null,
  ])
  assert.deepEqual(layerProgress('phase', 1, [], null), [
    1,
    1,
    null,
    null,
    null,
    null,
    null,
  ])
  assert.deepEqual(state, defaults())
})
test('Las capas del explorador se pueden aislar sin alterar el exterior ni la selección', () => {
  const visible = [false, false, false, false, true, false, false]
  const isolated = layerProgress('layers', 4, visible)
  assert.deepEqual(isolated, [null, null, null, null, 1, null, null])
  assert.deepEqual(layerProgress('exterior', 4, visible), Array(7).fill(1))
  assert.deepEqual(layerProgress('layers', 4, visible), isolated)
})
