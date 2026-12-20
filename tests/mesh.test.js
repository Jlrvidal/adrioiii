import test from 'node:test'
import assert from 'node:assert/strict'
import {
  architectureMesh,
  elevationFor,
  perimeter,
  triangles,
  plazaRing,
  streetRing,
  steps,
} from '../src/mesh.js'
import { framing } from '../src/orbit.js'
import { garageDoor, sitePoint } from '../src/site.js'

function area(ring) {
  return ring.reduce((sum, [x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length]
    return sum + (x * v - y * u) / 2
  }, 0)
}

test('La triangulación conserva la superficie del perímetro cóncavo', () => {
  const slab = triangles(perimeter)
  assert.equal(slab.length, perimeter.length - 2)
  assert.ok(slab.every((t) => area(t) > 0))
  assert.ok(
    Math.abs(slab.reduce((sum, t) => sum + area(t), 0) - area(perimeter)) <
      1e-8,
  )
})

test('Z00P00 sitúa la puerta en el extremo derecho de la calle, con la plaza al lado', () => {
  const [left, right] = garageDoor
  assert.ok(left > 8 && right < 10 && right - left > 1.5)
  for (const u of garageDoor) assert.equal(sitePoint(u, 6)[1], 1081)
  assert.ok(plazaRing.every(([x, y]) => x > 4.9 && y >= streetRing[2][1]))
  assert.ok(streetRing.every(([, y]) => y < perimeter[0][1]))
})

test('Las ocho etapas usan vértices válidos y la calzada queda solo en el frente', () => {
  const { vertices, opaque, count } = architectureMesh()
  assert.equal(vertices.length, count * 12)
  assert.equal(opaque % 3, 0)
  assert.equal(count % 3, 0)
  assert.ok(opaque > 0 && opaque < count)
  assert.ok(vertices.every(Number.isFinite))
  const levels = new Set()
  let road = 0
  for (let i = 0; i < vertices.length; i += 12) {
    const from = vertices[i + 10],
      to = vertices[i + 11]
    levels.add(from)
    assert.ok(0 <= from && from <= to && to < steps.length)
    if (vertices[i + 9] === 9) {
      road++
      assert.ok(vertices[i + 1] < -6)
    }
  }
  assert.ok(road > 0)
  assert.equal(levels.size, steps.length)
})

test('El encuadre conserva la puerta y la sección ordena ambos garajes en móvil y escritorio', () => {
  for (const aspect of [0.85, 1.3, 1.94]) {
    const view = framing(28, 6, aspect, 7, false)
    for (const u of garageDoor) {
      const [x, y] = sitePoint(u, 6)
      const point = view.project([(x - 557) / 75.8, (636 - y) / 75.8, 0])
      assert.ok(point.every((n) => Math.abs(n) < 1))
    }
    const cut = framing(12, 10, aspect, 7, true)
    const [first, second] = [-0.52, -1.52].map(
      (z) => cut.project([-3.8, -4.62, z])[1],
    )
    assert.ok(first > second && first < 1 && second > -1)
  }
})

test('Los alzados posteriores combinan ladrillo, vidrio y terrazas sin solapar huecos', () => {
  for (const edge of [2, 3, 4, 5, 10, 13, 14, 16, 17]) {
    for (let floor = 0; floor <= 3; floor++) {
      const { span, windows, clay, bays } = elevationFor(edge, floor)
      if (floor)
        assert.ok(
          bays.length > 0,
          'Terraza en tramo ' + edge + ' piso ' + floor,
        )
      else assert.equal(bays.length, 0)
      let last = 0
      for (const [a, b] of [...windows, ...bays].sort((a, b) => a[0] - b[0])) {
        assert.ok(a >= last && a < b && b <= span)
        last = b
      }
      if (edge === 2) assert.ok(clay.length >= 3 && windows.length >= 5)
    }
  }
})

test('El corte tiene cantos en cada forjado y separa el mobiliario del exterior', () => {
  const { vertices, environment, crane, sectionStart, opaque, count } =
    architectureMesh()
  assert.ok(
    environment < crane &&
      crane < sectionStart &&
      sectionStart < opaque &&
      opaque < count,
  )
  const levels = new Set()
  for (let i = 0; i < opaque * 12; i += 12) {
    const kind = vertices[i + 9]
    if (kind === 10 || kind === 11) assert.ok(i >= sectionStart * 12)
    if (kind === 10) assert.equal(vertices[i + 10], 7)
    if (kind === 11) levels.add(vertices[i + 10])
  }
  assert.deepEqual([...levels].sort(), [0, 1, 2, 3, 4, 5, 6, 7])
})
